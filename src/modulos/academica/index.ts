import { registrarFonte } from '../../nucleo/agenda';
import { fonteAcademica } from './agenda';

// O módulo se registra ao ser importado (uma vez, em App.tsx).
registrarFonte(fonteAcademica);
