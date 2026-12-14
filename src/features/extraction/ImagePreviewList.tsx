import React from 'react';
import type { ProcessedImage } from '../../types';
import { useCopyToClipboard } from '../../hooks/useCopyToClipboard';
import { ImageCard } from './ImageCard';

interface ImagePreviewListProps {
  images: ProcessedImage[];
  disableExtract?: boolean;
  onRemoveImage: (id: string) => void;
  onExtractSingle: (id: string) => void;
  onViewResult: (image: ProcessedImage) => void;
}

export const ImagePreviewList: React.FC<ImagePreviewListProps> = ({
  images,
  disableExtract = false,
  onRemoveImage,
  onExtractSingle,
  onViewResult
}) => {
  const { copy, status: copyStatus, copiedKey } = useCopyToClipboard();

  const handleCopyText = (id: string, text: string, e: React.MouseEvent) => {
    e.stopPropagation();
    void copy(text, id);
  };

  if (images.length === 0) return null;

  return (
    <div className="w-full">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {images.map((img, index) => (
          <ImageCard
            key={img.id}
            image={img}
            index={index}
            disableExtract={disableExtract}
            isCopied={copiedKey === img.id && copyStatus === 'copied'}
            isCopyFailed={copiedKey === img.id && copyStatus === 'failed'}
            onCopyText={handleCopyText}
            onRemoveImage={onRemoveImage}
            onExtractSingle={onExtractSingle}
            onViewResult={onViewResult}
          />
        ))}
      </div>
    </div>
  );
};
