import { registrarFonte } from '../../nucleo/agenda';
import { fonteSaude } from './agenda';

// O módulo se registra ao ser importado (uma vez, em App.tsx).
registrarFonte(fonteSaude);
