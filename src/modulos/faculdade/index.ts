import { registrarFonte } from '../../nucleo/agenda';
import { fonteFaculdade } from './agenda';

// O módulo se registra ao ser importado (uma vez, em App.tsx).
registrarFonte(fonteFaculdade);
