import type { Area } from '../visual/areas';
import { EstadoVazio } from '../visual/componentes/EstadoVazio';

/** Página das áreas que chegam nas próximas etapas: sem botões que não fazem nada. */
export function AreaEmBreve({ area }: { area: Area }) {
  return (
    <div className="pagina pagina-vazia">
      <EstadoVazio titulo={area.nome} texto="Esta área chega numa próxima etapa." />
    </div>
  );
}
