import React, { useCallback, useEffect, useMemo, useState } from 'react';
// @ts-ignore
import Uppy, { BasePlugin, UploadResult, UppyFile } from '@uppy/core';
// @ts-ignore
import { useFetch } from '@gitroom/helpers/utils/custom.fetch';
import {
  getUppyUploadPlugin,
  WaitForMediaProcessing,
} from '@gitroom/react/helpers/uppy.upload';
import { Dashboard, FileInput, ProgressBar } from '@uppy/react';

// Uppy styles
import { useVariables } from '@gitroom/react/helpers/variable.context';
import Compressor from '@uppy/compressor';
import { useT } from '@gitroom/react/translation/get.transation.service.client';
import { useToaster } from '@gitroom/react/toaster/toaster';
import { useLaunchStore } from '@gitroom/frontend/components/new-launch/store';

export class CompressionWrapper<M = any, B = any> extends Compressor<any, any> {
  override async prepareUpload(fileIDs: string[]) {
    const { files } = this.uppy.getState();

    // 1) Skip GIFs (and anything missing)
    const filteredIDs = fileIDs.filter((id) => {
      const f = files[id];
      if (!f) return false;

      const type = f.type ?? '';
      const name = (f.name ?? '').toLowerCase();
      const isGif = type === 'image/gif' || name.endsWith('.gif');

      return !isGif;
    });

    // 2) Let @uppy/compressor do its work (convert/resize/etc)
    return super.prepareUpload(filteredIDs);
  }
}

async function isQuickTimeVideo(file: Blob) {
  const header = await file.slice(4, 12).text().catch(() => '');
  return header === 'ftypqt  ';
}

export function useUppyUploader(props: {
  // @ts-ignore
  onUploadSuccess: (result: UploadResult) => void;
  onStart: () => void;
  onEnd: () => void;
  allowedFileTypes: string;
}) {
  const setLocked = useLaunchStore((state) => state.setLocked);
  const toast = useToaster();
  const t = useT();
  const {
    storageProvider,
    backendUrl,
    disableImageCompression,
    mediaProcessing,
  } = useVariables();
  const { onUploadSuccess, allowedFileTypes } = props;
  const fetch = useFetch();
  return useMemo(() => {
    // Track file order to maintain original sequence after upload
    let fileOrderIndex = 0;

    const uppy2 = new Uppy({
      autoProceed: true,
      restrictions: {
        // maxNumberOfFiles: 5,
        // allowedFileTypes: allowedFileTypes.split(','),
        maxFileSize: 1000000000, // Default 1GB, but we'll override with custom validation
      },
    });

    uppy2.addPreProcessor(async (fileIDs) => {
      const allowedTypes = allowedFileTypes.split(',').map((type) => type.trim());
      const expandedTypes = allowedTypes.flatMap((type) => {
        if (type === 'image/*') {
          return ['image/png', 'image/jpeg', 'image/jpg', 'image/gif', 'image/webp'];
        }
        if (type === 'video/*') {
          return ['video/mp4', 'video/mpeg', 'video/quicktime'];
        }
        if (type === 'video/mp4' && mediaProcessing) {
          return ['video/mp4', 'video/quicktime'];
        }
        return [type];
      });

      const supportsQuickTime = expandedTypes.includes('video/quicktime');
      for (const id of fileIDs) {
        const file = uppy2.getFile(id);
        if (!file) continue;

        const isAllowed = expandedTypes.some((type) =>
          type.endsWith('/*')
            ? file.type?.startsWith(type.slice(0, -1))
            : file.type === type
        );
        const isQuickTime =
          !supportsQuickTime &&
          (file.type === 'video/quicktime' ||
            ((file.type === 'video/mp4' || /\.mp4$/i.test(file.name || '')) &&
              (await isQuickTimeVideo(file.data))));

        if (isAllowed && !isQuickTime) continue;

        const message = isQuickTime
          ? t(
              'upload_quicktime_export_as_mp4',
              '{{name}} is a QuickTime video. Export it as MP4 and upload it again.',
              { name: file.name }
            )
          : t(
              'upload_file_type_not_supported',
              '{{name}} has an unsupported file type. Allowed types: {{types}}.',
              { name: file.name, types: allowedFileTypes }
            );
        uppy2.log(message, 'error');
        uppy2.info(message, 'error', 5000);
        toast.show(message, 'warning');
        uppy2.removeFile(id);
        throw new Error(message);
      }
    });

    uppy2.addPreProcessor((fileIDs) => {
      return new Promise<void>((resolve, reject) => {
        const files = uppy2.getFiles();

        for (const file of files) {
          if (fileIDs.includes(file.id)) {
            const isImage = file.type?.startsWith('image/');
            const isVideo = file.type?.startsWith('video/');

            const maxImageSize = 30 * 1024 * 1024; // 30MB
            const maxVideoSize = 1000 * 1024 * 1024; // 1GB

            if (isImage && file.size > maxImageSize) {
              const error = new Error(
                `Image file "${file.name}" is too large. Maximum size allowed is 30MB.`
              );
              uppy2.log(error.message, 'error');
              uppy2.info(error.message, 'error', 5000);
              toast.show(
                `Image file is too large. Maximum size allowed is 30MB.`
              );
              uppy2.removeFile(file.id); // Remove file from queue
              return reject(error);
            }

            if (isVideo && file.size > maxVideoSize) {
              const error = new Error(
                `Video file "${file.name}" is too large. Maximum size allowed is 1GB.`
              );
              uppy2.log(error.message, 'error');
              uppy2.info(error.message, 'error', 5000);
              toast.show(
                `Video file is too large. Maximum size allowed is 1GB.`
              );
              uppy2.removeFile(file.id); // Remove file from queue
              return reject(error);
            }
          }
        }

        resolve();
      });
    });

    const { plugin, options } = getUppyUploadPlugin(
      storageProvider,
      fetch,
      backendUrl
    );

    uppy2.use(plugin, options);
    // installed whenever the record can come back "processing", so the backend
    // decides; it passes files through untouched when the row is already ready
    if (storageProvider === 'cloudflare') {
      uppy2.use(WaitForMediaProcessing, {
        fetch,
        processingMessage: t('processing', 'Processing...'),
        fallbackMessage: t(
          'could_not_optimize_file',
          'Could not optimize the file, the original will be used'
        ),
      });
    }
    // the normalizer resizes on the server, shrinking first would only make it upscale a blurry copy
    if (!disableImageCompression && !mediaProcessing) {
      uppy2.use(CompressionWrapper, {
        convertTypes: ['image/jpeg', 'image/png', 'image/webp'],
        maxWidth: 1000,
        maxHeight: 1000,
        quality: 1,
      });
    }
    // Set additional metadata when a file is added
    uppy2.on('file-added', (file) => {
      setLocked(true);
      uppy2.setFileMeta(file.id, {
        useCloudflare: storageProvider === 'cloudflare' ? 'true' : 'false', // Example of adding a custom field
        addedOrder: fileOrderIndex++, // Track original order for sorting after upload
        // Add more fields as needed
      });
    });
    uppy2.on('error', (result) => {
      // a single file failing leaves the batch running, 'complete' reports it with the rest
      if (Object.keys(uppy2.getState().currentUploads).length) {
        return;
      }
      uppy2.cancelAll();
      setLocked(false);
      props.onEnd();
      fileOrderIndex = 0;
    });
    uppy2.on('upload-start', () => {
      props.onStart();
    });
    uppy2.on('complete', async (result) => {
      console.log(result);
      for (const file of [...result.successful, ...(result.failed || [])]) {
        uppy2.removeFile(file.id);
      }

      if (result.failed?.length) {
        toast.show(
          t(
            'some_files_failed_to_upload',
            'Some files failed to upload, please try again'
          ),
          'warning'
        );
      }

      props.onEnd();
      // Sort results by original add order to maintain file sequence
      const sortedSuccessful = [...result.successful].sort((a, b) => {
        const orderA = +((a.meta as any)?.addedOrder ?? 0);
        const orderB = +((b.meta as any)?.addedOrder ?? 0);
        return orderA - orderB;
      });

      if (storageProvider === 'local') {
        setLocked(false);
        fileOrderIndex = 0;
        onUploadSuccess(sortedSuccessful.map((p) => p.response.body));
        return;
      }

      setLocked(false);
      fileOrderIndex = 0;
      onUploadSuccess(sortedSuccessful.map((p) => p.response.body.saved));
    });
    uppy2.on('upload-success', (file, response) => {
      const current = uppy2.getState().files[file.id];
      if (!current) {
        return;
      }
      // @ts-ignore
      uppy2.setFileState(file.id, {
        // @ts-ignore
        progress: current.progress,
        // @ts-ignore
        uploadURL: response.body.Location,
        response: response,
        isPaused: false,
      });
    });
    return uppy2;
  }, []);
}
