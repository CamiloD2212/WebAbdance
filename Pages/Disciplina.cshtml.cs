using Microsoft.AspNetCore.Mvc.RazorPages;
using System.Collections.Generic;
using WebAbdance.Models;

namespace WebAbdance.Pages;

public class DisciplinaModel : PageModel
{
    public List<Profesor> Profesores { get; set; } = new List<Profesor>();

    public void OnGet()
    {
        Profesores = new List<Profesor>
        {
            new Profesor { 
                Id = 7, 
                Nombre = "Pricila Pedrozo", 
                Disciplina = "K-Pop", 
                Categoria = "Ritmos Coreográficos",
                Edades = "Libre",
                Dias = "Sábados",
                Horario = "16:00 HS",
                ImagenSinFondo = "/Recursos/Profes/Pricila_Pedrozo_SinFondo.png", 
                ImagenFlyer = "/Recursos/Profes/Pricila_Pedrozo_Flayer.jpg" 
            },
            new Profesor { 
                Id = 2, 
                Nombre = "Aryana Toledo", 
                Disciplina = "Reggaeton", 
                Categoria = "Salsa y Bachata",
                Edades = "12 a 18 años",
                Dias = "Martes y Jueves",
                Horario = "18:00 HS",
                ImagenSinFondo = "/Recursos/Profes/Aryana_Toledo_SinFondo.png", 
                ImagenFlyer = "/Recursos/Profes/Aryana_Toledo_Flayer.jpg" 
            },
            new Profesor { 
                Id = 4, 
                Nombre = "Desireé Alvez", 
                Disciplina = "Baby Mix", 
                Categoria = "Ritmos Coreográficos",
                Edades = "3 A 6 AÑOS",
                Dias = "Martes y Jueves",
                Horario = "17:00 HS",
                ImagenSinFondo = "/Recursos/Profes/Desireé_Alvez_SinFondo.png", 
                ImagenFlyer = "/Recursos/Profes/Desiré_Alvez_Flayer.jpg" 
            },
            new Profesor { 
                Id = 1, 
                Nombre = "Ale Buffa", 
                Disciplina = "Juvenil Adultos Mix", 
                Categoria = "Ritmos Coreográficos",
                Edades = "+15 Años",
                Dias = "Lunes y Miércoles",
                Horario = "21:00 HS",
                ImagenSinFondo = "/Recursos/Profes/Ale_Buffa_SinFondo.png", 
                ImagenFlyer = "/Recursos/Profes/Ale_Buffa_Flayer.jpg" 
            },
            new Profesor { 
                Id = 5, 
                Nombre = "Florencia Monutti", 
                Disciplina = "Danza Árabe", 
                Categoria = "Danza Árabe",
                Edades = "Adolescentes y Adultos",
                Dias = "Viernes",
                Horario = "19:00 HS",
                ImagenSinFondo = "/Recursos/Profes/Florencia_Monutti_SinFondo.png", 
                ImagenFlyer = "/Recursos/Profes/Florencia_Monutti_Flayer.jpg" 
            },
            new Profesor { 
                Id = 3, 
                Nombre = "Celia Retamozo", 
                Disciplina = "Contemporáneo", 
                Categoria = "Ritmos Coreográficos",
                Edades = "Adultos",
                Dias = "Lunes y Miércoles",
                Horario = "20:00 HS",
                ImagenSinFondo = "/Recursos/Profes/Celia_Retamozo_SinFondo.png", 
                ImagenFlyer = "/Recursos/Profes/Celia_Retamozo_Flayer.jpg" 
            },
            new Profesor { 
                Id = 6, 
                Nombre = "Lautaro Canela", 
                Disciplina = "Infantil Mix", 
                Categoria = "Ritmos Coreográficos",
                Edades = "9 A 11 AÑOS",
                Dias = "Martes y Jueves",
                Horario = "19:00 HS",
                ImagenSinFondo = "/Recursos/Profes/Lautaro_Canela_SinFondo.png", 
                ImagenFlyer = "/Recursos/Profes/Lautaro_Canela_Flayer.jpg" 
            }
        };
    }
}
