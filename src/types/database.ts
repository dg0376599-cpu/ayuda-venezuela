export type TipoCentro = "acopio" | "refugio" | "hospital" | "otro";
export type Urgencia = "baja" | "media" | "alta";
export type TipoConsumo = "comida" | "bebida" | "medicamento" | "otro";
export type MotivoReporte =
  | "informacion_falsa"
  | "centro_no_existe"
  | "comportamiento_sospechoso"
  | "robo_insumos"
  | "abuso_o_maltrato"
  | "otro";
export type CategoriaInsumo = "juguetes" | "ropa_infantil";
export type TallaRangoEdad = "0-2 años" | "3-5 años" | "6-8 años" | "9-12 años";

export type Centro = {
  id: string;
  user_id: string;
  nombre: string;
  tipo: TipoCentro;
  direccion: string | null;
  municipio: string | null;
  lat: number | null;
  lng: number | null;
  telefono: string | null;
  foto_url: string | null;
  horario: string | null;
  activo: boolean;
  bajo_revision: boolean;
  created_at: string;
};

export type Inventario = {
  id: string;
  centro_id: string;
  insumo: string;
  cantidad: number | null;
  unidad: string | null;
  categoria: CategoriaInsumo | null;
  talla_rango_edad: TallaRangoEdad | null;
  updated_at: string;
};

export type Necesidad = {
  id: string;
  centro_id: string;
  insumo: string;
  urgencia: Urgencia;
  categoria: CategoriaInsumo | null;
  talla_rango_edad: TallaRangoEdad | null;
  created_at: string;
};

export type PersonaIngresada = {
  id: string;
  centro_id: string;
  nombre_completo: string;
  cedula: string;
  estado: string | null;
  created_at: string;
};

export type RegistroConsumo = {
  id: string;
  centro_id: string;
  persona_id: string | null;
  inventario_id: string;
  cantidad: number;
  tipo: TipoConsumo;
  registrado_en: string;
};

export type AvisoLlegada = {
  id: string;
  centro_id: string;
  nombre_visitante: string | null;
  telefono_visitante: string | null;
  que_lleva: string | null;
  atendido: boolean;
  created_at: string;
};

export type ReporteCentro = {
  id: string;
  centro_id: string;
  motivo: MotivoReporte;
  descripcion: string | null;
  created_at: string;
};

export type ColaboradorCentro = {
  id: string;
  centro_id: string;
  email_invitado: string;
  user_id: string | null;
  invitado_en: string;
  aceptado: boolean;
};

export type BuscarPersonaResult = {
  centro_nombre: string;
  centro_tipo: TipoCentro;
  centro_telefono: string | null;
  centro_direccion: string | null;
  centro_municipio: string | null;
  estado: string | null;
  fecha_ingreso: string;
};

export type Database = {
  public: {
    Tables: {
      centros: {
        Row: Centro;
        Insert: Omit<Centro, "id" | "created_at" | "activo" | "bajo_revision">;
        Update: Partial<Omit<Centro, "id" | "user_id" | "created_at">>;
        Relationships: [];
      };
      inventario: {
        Row: Inventario;
        Insert: Omit<Inventario, "id" | "updated_at">;
        Update: Partial<Omit<Inventario, "id" | "centro_id" | "updated_at">>;
        Relationships: [];
      };
      necesidades: {
        Row: Necesidad;
        Insert: Omit<Necesidad, "id" | "created_at">;
        Update: Partial<Omit<Necesidad, "id" | "centro_id" | "created_at">>;
        Relationships: [];
      };
      personas_ingresadas: {
        Row: PersonaIngresada;
        Insert: Omit<PersonaIngresada, "id" | "created_at">;
        Update: Partial<Omit<PersonaIngresada, "id" | "centro_id" | "created_at">>;
        Relationships: [];
      };
      registros_consumo: {
        Row: RegistroConsumo;
        Insert: Omit<RegistroConsumo, "id" | "registrado_en">;
        Update: Partial<Omit<RegistroConsumo, "id" | "centro_id" | "registrado_en">>;
        Relationships: [];
      };
      avisos_llegada: {
        Row: AvisoLlegada;
        Insert: Omit<AvisoLlegada, "id" | "created_at" | "atendido">;
        Update: Partial<Omit<AvisoLlegada, "id" | "centro_id" | "created_at">>;
        Relationships: [];
      };
      reportes_centro: {
        Row: ReporteCentro;
        Insert: Omit<ReporteCentro, "id" | "created_at">;
        Update: Partial<Omit<ReporteCentro, "id" | "centro_id" | "created_at">>;
        Relationships: [];
      };
      colaboradores_centro: {
        Row: ColaboradorCentro;
        Insert: Pick<ColaboradorCentro, "centro_id" | "email_invitado">;
        Update: Partial<Pick<ColaboradorCentro, "aceptado" | "user_id">>;
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: {
      buscar_persona: {
        Args: { p_nombre: string; p_cedula: string };
        Returns: BuscarPersonaResult[];
      };
      es_admin: {
        Args: Record<string, never>;
        Returns: boolean;
      };
      puede_gestionar_centro: {
        Args: { p_centro_id: string };
        Returns: boolean;
      };
      aceptar_invitaciones_pendientes: {
        Args: Record<string, never>;
        Returns: number;
      };
    };
  };
};
