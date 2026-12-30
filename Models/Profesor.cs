namespace WebAbdance.Models;

public class Profesor
{
    public int Id { get; set; }
    public string Nombre { get; set; } = string.Empty;
    public string Disciplina { get; set; } = string.Empty;
    public string Categoria { get; set; } = string.Empty;
    public string Edades { get; set; } = string.Empty;
    public string Dias { get; set; } = string.Empty;
    public string Horario { get; set; } = string.Empty;
    public string ImagenSinFondo { get; set; } = string.Empty;
    public string ImagenFlyer { get; set; } = string.Empty;
}
