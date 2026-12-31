using System;

namespace WebAbdance.Models
{
    public class Evento
    {
        public int Id { get; set; }
        public string? Titulo { get; set; }
        public string? Descripcion { get; set; }
        public DateTime FechaEvento { get; set; }
        public DateTime FechaCierreVenta { get; set; }
        public string? ImagenPortada { get; set; }
        public string? Lugar { get; set; }
    }
}
