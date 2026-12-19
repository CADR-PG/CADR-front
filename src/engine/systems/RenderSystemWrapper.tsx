import { Suspense } from 'react';
import useEntities from '@/hooks/useEntities';
import { RenderSystem } from './RenderSystem';

export default function RenderSystemWrapper() {
  const entities = useEntities();

  return entities.map((entity) => (
    <Suspense fallback={null} key={entity}>
      <RenderSystem entity={entity} />
    </Suspense>
  ));
}
