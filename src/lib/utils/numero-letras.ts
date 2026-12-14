// Cantidades en letra para contratos: 4500000 → "CUATRO MILLONES QUINIENTOS MIL PESOS 00/100 M.N."

const UNIDADES = ['', 'UN', 'DOS', 'TRES', 'CUATRO', 'CINCO', 'SEIS', 'SIETE', 'OCHO', 'NUEVE']
const DIEZ_A_VEINTINUEVE = [
  'DIEZ', 'ONCE', 'DOCE', 'TRECE', 'CATORCE', 'QUINCE', 'DIECISÉIS', 'DIECISIETE', 'DIECIOCHO', 'DIECINUEVE',
  'VEINTE', 'VEINTIÚN', 'VEINTIDÓS', 'VEINTITRÉS', 'VEINTICUATRO', 'VEINTICINCO', 'VEINTISÉIS', 'VEINTISIETE', 'VEINTIOCHO', 'VEINTINUEVE',
]
const DECENAS = ['', '', '', 'TREINTA', 'CUARENTA', 'CINCUENTA', 'SESENTA', 'SETENTA', 'OCHENTA', 'NOVENTA']
const CENTENAS = ['', 'CIENTO', 'DOSCIENTOS', 'TRESCIENTOS', 'CUATROCIENTOS', 'QUINIENTOS', 'SEISCIENTOS', 'SETECIENTOS', 'OCHOCIENTOS', 'NOVECIENTOS']

/** 0–999 en letra ("" para 0). */
function hasta999(n: number): string {
  if (n === 0) return ''
  if (n === 100) return 'CIEN'
  const c = Math.floor(n / 100)
  const resto = n % 100
  let dec = ''
  if (resto >= 10 && resto < 30) dec = DIEZ_A_VEINTINUEVE[resto - 10]
  else if (resto >= 30) {
    const d = Math.floor(resto / 10)
    const u = resto % 10
    dec = DECENAS[d] + (u ? ` Y ${UNIDADES[u]}` : '')
  } else dec = UNIDADES[resto]
  return [CENTENAS[c], dec].filter(Boolean).join(' ')
}

/** Entero ≥ 0 en letra (hasta billones). */
export function enteroALetras(n: number): string {
  const entero = Math.floor(Math.abs(n))
  if (entero === 0) return 'CERO'
  const millones = Math.floor(entero / 1_000_000)
  const miles = Math.floor((entero % 1_000_000) / 1000)
  const resto = entero % 1000
  const partes: string[] = []
  if (millones) partes.push(millones === 1 ? 'UN MILLÓN' : `${enteroALetras(millones)} MILLONES`)
  if (miles) partes.push(miles === 1 ? 'MIL' : `${hasta999(miles)} MIL`)
  if (resto) partes.push(hasta999(resto))
  return partes.join(' ')
}

/** Monto en pesos con centavos, formato de contrato mexicano. */
export function pesosALetras(monto: number): string {
  const entero = Math.floor(monto)
  const centavos = Math.round((monto - entero) * 100)
  // "UN MILLÓN DE PESOS", "DOS MILLONES DE PESOS" (cuando no hay miles ni unidades después).
  const letras = enteroALetras(entero)
  const de = entero >= 1_000_000 && entero % 1_000_000 === 0 ? ' DE' : ''
  return `${letras}${de} ${entero === 1 ? 'PESO' : 'PESOS'} ${String(centavos).padStart(2, '0')}/100 M.N.`
}
