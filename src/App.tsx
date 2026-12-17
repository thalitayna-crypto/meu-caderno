import { HashRouter, Route, Routes } from 'react-router';
import './modulos/financas';
import './modulos/calendario';
import './modulos/faculdade';
import './modulos/trabalho';
import './modulos/academica';
import './modulos/saude';
import './modulos/estagio';
import { Casco } from './casco/Casco';
import { ProvedorApp, useApp, useConsulta } from './estado';
import { banco as bancoPadrao, lerMeta, type Banco } from './nucleo/banco/banco';
import type { Motor } from './nucleo/sincronizacao/motor';
import { Calendario } from './modulos/calendario/telas/Calendario';
import { Faculdade } from './modulos/faculdade/telas/Faculdade';
import { Trabalho } from './modulos/trabalho/telas/Trabalho';
import { Academica } from './modulos/academica/telas/Academica';
import { Estudos } from './modulos/estudos/telas/Estudos';
import { Saude } from './modulos/saude/telas/Saude';
import { Estagio } from './modulos/estagio/telas/Estagio';
import { Financas } from './modulos/financas/telas/Financas';
import { ProvedorLancador } from './modulos/financas/telas/Lancador';
import { motor as motorPadrao } from './servicos';
import { AreaEmBreve } from './telas/AreaEmBreve';
import { BoasVindas } from './telas/BoasVindas';
import { Configuracoes } from './telas/Configuracoes';
import { Hoje } from './telas/Hoje';
import { AREAS } from './visual/areas';

interface Props {
  db?: Banco;
  motor?: Motor | null;
}

function Rotas() {
  const { db } = useApp();
  // `{ vista }` para distinguir "ainda carregando" (undefined) de "nunca vista".
  const estado = useConsulta(async () => ({ vista: (await lerMeta<boolean>(db, 'boasVindasVista')) === true }), [db]);
  if (!estado) return null;
  if (!estado.vista) return <BoasVindas />;
  return (
    <Casco>
      <ProvedorLancador>
        <Routes>
          <Route path="/" element={<Hoje />} />
          <Route path="/financas/*" element={<Financas />} />
          <Route path="/calendario" element={<Calendario />} />
          <Route path="/faculdade/*" element={<Faculdade />} />
          <Route path="/trabalho/*" element={<Trabalho />} />
          <Route path="/academica/*" element={<Academica />} />
          <Route path="/estudos/*" element={<Estudos />} />
          <Route path="/saude/*" element={<Saude />} />
          <Route path="/estagio/*" element={<Estagio />} />
          {AREAS.filter((a) => !a.pronta).map((a) => (
            <Route key={a.id} path={a.rota} element={<AreaEmBreve area={a} />} />
          ))}
          <Route path="/configuracoes" element={<Configuracoes />} />
          <Route path="*" element={<Hoje />} />
        </Routes>
      </ProvedorLancador>
    </Casco>
  );
}

export default function App({ db = bancoPadrao, motor = motorPadrao }: Props) {
  return (
    <ProvedorApp db={db} motor={motor}>
      <HashRouter>
        <Rotas />
      </HashRouter>
    </ProvedorApp>
  );
}
