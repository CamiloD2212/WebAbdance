using Microsoft.AspNetCore.Mvc.RazorPages;
using System;
using System.Collections.Generic;
using System.Linq;
using WebAbdance.Models;

namespace WebAbdance.Pages;

public class EventosModel : PageModel
{
    public List<Evento> Eventos { get; set; } = new List<Evento>();
    public List<Evento> ProximosEventos { get; set; } = new List<Evento>();
    public List<Evento> EventosPasados { get; set; } = new List<Evento>();

    public void OnGet()
    {
        var eventosMock = new List<Evento>
        {
            new Evento {
                Id = 1,
                Titulo = "Gala de Invierno",
                Descripcion = "Nuestra tradicional presentación de invierno para combatir el frío a puro ritmo y talento. Prepárate para una noche llena de sorpresas, coreografías increíbles y toda la energía de nuestros alumnos.",
                FechaEvento = new DateTime(2026, 7, 25),
                FechaCierreVenta = new DateTime(2026, 7, 20),
                ImagenPortada = "/Recursos/Banner/GALA DE INVIERNO.png",
                Lugar = "Teatro Principal"
            },
            new Evento {
                Id = 2,
                Titulo = "Gala Fin de Año",
                Descripcion = "El gran cierre del ciclo donde todas las disciplinas muestran su máximo nivel artístico. Es el momento donde coronamos todo un año de esfuerzo y dedicación.",
                FechaEvento = new DateTime(2026, 12, 15),
                FechaCierreVenta = new DateTime(2026, 12, 10),
                ImagenPortada = "/Recursos/Banner/Gala Fin de Año.jpg",
                Lugar = "Estudio Central"
            },
            new Evento {
                Id = 3,
                Titulo = "Primer Gala Show",
                Descripcion = "Un evento especial diseñado para nuevos talentos y primeras experiencias en escenario. Ven a apoyar a las nuevas promesas de nuestra academia.",
                FechaEvento = new DateTime(2026, 9, 10),
                FechaCierreVenta = new DateTime(2026, 9, 5),
                ImagenPortada = "/Recursos/Banner/Primer gala Show.png",
                Lugar = "Teatro Principal"
            },
            new Evento {
                Id = 4,
                Titulo = "Show Bienal 2025",
                Descripcion = "Rememorando el gran evento de nuestra academia. ¡Prepárate para la próxima edición! Un espectáculo inigualable que quedará en la historia.",
                FechaEvento = new DateTime(2025, 11, 20),
                FechaCierreVenta = new DateTime(2025, 11, 15),
                ImagenPortada = "/Recursos/Banner/SHOW BIENAL 2025.png",
                Lugar = "Estadio Arena"
            }
        };

        Eventos = eventosMock.OrderByDescending(e => e.FechaEvento).ToList();
        
        var today = DateTime.Today;
        ProximosEventos = eventosMock.Where(e => e.FechaEvento >= today).OrderBy(e => e.FechaEvento).ToList();
        EventosPasados = eventosMock.Where(e => e.FechaEvento < today).OrderByDescending(e => e.FechaEvento).ToList();
    }
}
