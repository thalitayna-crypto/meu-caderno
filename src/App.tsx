import { HashRouter, Route, Routes } from 'react-router';
import { Casco } from './casco/Casco';
import { ProvedorApp } from './estado';
import { banco as bancoPadrao, type Banco } from './nucleo/banco/banco';
import type { Motor } from './nucleo/sincronizacao/motor';
import { motor as motorPadrao } from './servicos';
import { AreaEmBreve } from './telas/AreaEmBreve';
import { Hoje } from './telas/Hoje';
import { AREAS } from './visual/areas';

interface Props {
  db?: Banco;
  motor?: Motor | null;
}

export default function App({ db = bancoPadrao, motor = motorPadrao }: Props) {
  return (
    <ProvedorApp db={db} motor={motor}>
      <HashRouter>
        <Casco>
          <Routes>
            <Route path="/" element={<Hoje />} />
            {AREAS.filter((a) => a.id !== 'hoje').map((a) => (
              <Route key={a.id} path={a.rota} element={<AreaEmBreve area={a} />} />
            ))}
            <Route path="*" element={<Hoje />} />
          </Routes>
        </Casco>
      </HashRouter>
    </ProvedorApp>
  );
}
