export function Photo({
  image,
  alt,
  eager = false,
  className = '',
}: {
  image: 'gym' | 'weights' | 'training';
  alt: string;
  eager?: boolean;
  className?: string;
}) {
  return (
    <img
      className={className}
      src={`/images/${image}-600.webp`}
      srcSet={`/images/${image}-600.webp 600w, /images/${image}-1200.webp 1200w`}
      sizes={
        eager
          ? '(max-width: 768px) 100vw, 55vw'
          : '(max-width: 640px) 100vw, (max-width: 1000px) 50vw, 33vw'
      }
      width="1200"
      height="800"
      alt={alt}
      loading={eager ? 'eager' : 'lazy'}
      decoding="async"
      fetchPriority={eager ? 'high' : 'auto'}
    />
  );
}
