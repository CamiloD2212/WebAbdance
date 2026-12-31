using System.Text.Json;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.RazorPages;
using WebAbdance.Models;

namespace WebAbdance.Pages;

public class ProfesoresModel : PageModel
{
    private static readonly JsonSerializerOptions JsonOptions = new()
    {
        PropertyNamingPolicy = JsonNamingPolicy.CamelCase
    };

    [BindProperty(SupportsGet = true)]
    public string? Disciplina { get; set; }

    public DisciplinaInfo? CurrentDisciplina { get; private set; }

    public IReadOnlyList<DisciplinaInfo> AllDisciplinas => DisciplinaCatalog.All;

    public IReadOnlyList<ProfesorInfo> Profesores { get; private set; } = Array.Empty<ProfesorInfo>();

    public string ProfesoresJson { get; private set; } = "[]";

    public void OnGet()
    {
        var matched = DisciplinaCatalog.GetBySlug(Disciplina);
        if (matched is not null)
        {
            CurrentDisciplina = matched;
            Profesores = matched.Profesores;
        }
        else
        {
            CurrentDisciplina = null;
            Profesores = DisciplinaCatalog.All
                .SelectMany(d => d.Profesores)
                .GroupBy(p => p.Name, StringComparer.OrdinalIgnoreCase)
                .Select(g => g.First())
                .ToList();
        }

        ProfesoresJson = JsonSerializer.Serialize(Profesores, JsonOptions);
    }
}
