import { z } from 'zod'

// Zod v4: el transform va antes de .optional() para que una llave ausente siga ausente (ERROR-JOURNAL #12).
const texto = (max: number) => z.string().trim().max(max).transform((v) => v || null).nullable().optional()

/** PATCH de la pestaña "Datos Whaapy": solo los campos que el usuario cambió. */
export const whaapyFichaPatchSchema = z.object({
  nombre: texto(150),
  email: z.string().trim().max(150).transform((v) => v || null).refine((v) => !v || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v), { message: 'Correo inválido' }).nullable().optional(),
  empresa: texto(150),
  direccion: texto(300),
  ciudad: texto(100),
  estado: texto(100),
  codigoPostal: texto(10),
  // Vacío = no se cambia (Whaapy exige un país; su default es MX).
  pais: z.string().trim().toUpperCase().refine((v) => v === '' || /^[A-Z]{2}$/.test(v), { message: 'País: clave de 2 letras (MX)' }).transform((v) => v || undefined).optional(),
  nuevaNota: z.string().trim().min(1, { message: 'La nota está vacía' }).max(5000).optional(),
  tags: z.array(z.string().trim().min(1).max(60)).max(50).optional(),
  campos: z.record(z.string().trim().min(1).max(80), z.string().max(2000)).optional(),
})
