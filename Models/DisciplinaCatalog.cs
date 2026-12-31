using System.Collections.Generic;
using System.Linq;

namespace WebAbdance.Models;

public record ProfesorInfo(string Name, string ImageUrl, string Category, string Age, string Days, string Time, int Spots = 10);
public record DisciplinaInfo(string Slug, string Nombre, IReadOnlyList<ProfesorInfo> Profesores);

public static class DisciplinaCatalog
{
    public static IReadOnlyList<DisciplinaInfo> All { get; } = new List<DisciplinaInfo>
    {
        new DisciplinaInfo("danza-arabe", "Danza Árabe", new List<ProfesorInfo>
        {
            new ProfesorInfo("Florencia Monutti", "/Recursos/Profes/Florencia_Monutti_SinFondo.png", "DANZA\nÁRABE", "Adolescentes y Adultos", "Viernes", "19:00 HS")
        }),
        new DisciplinaInfo("ritmos-coreograficos", "Ritmos Coreográficos", new List<ProfesorInfo>
        {
            new ProfesorInfo("Ale Buffa", "/Recursos/Profes/Ale_Buffa_SinFondo.png", "JUVENIL\nADULTOS\nMIX", "+15 Años", "Lunes y Miércoles", "21:00 HS"),
            new ProfesorInfo("Pricila Pedrozo", "/Recursos/Profes/Pricila_Pedrozo_SinFondo.png", "K-POP", "Libre", "Sábados", "16:00 HS"),
            new ProfesorInfo("Desireé Alvez", "/Recursos/Profes/Desireé_Alvez_SinFondo.png", "BABY\nMIX", "3 A 6 AÑOS", "Martes y Jueves", "17:00 HS"),
            new ProfesorInfo("Celia Retamozo", "/Recursos/Profes/Celia_Retamozo_SinFondo.png", "CONTEMPORÁNEO", "Adultos", "Lunes y Miércoles", "20:00 HS"),
            new ProfesorInfo("Lautaro Canela", "/Recursos/Profes/Lautaro_Canela_SinFondo.png", "INFANTIL\nMIX", "9 A 11 AÑOS", "Martes y Jueves", "19:00 HS")
        }),
        new DisciplinaInfo("salsa-y-bachata", "Salsa y Bachata", new List<ProfesorInfo>
        {
            new ProfesorInfo("Aryana Toledo", "/Recursos/Profes/Aryana_Toledo_SinFondo.png", "REGGAETON", "12 a 18 años", "Martes y Jueves", "18:00 HS")
        })
    };

    public static DisciplinaInfo? GetBySlug(string? slug)
    {
        if (string.IsNullOrWhiteSpace(slug)) return null;
        return All.FirstOrDefault(d => d.Slug.Equals(slug.Trim(), System.StringComparison.OrdinalIgnoreCase));
    }
}
