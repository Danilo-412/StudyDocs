using Microsoft.AspNetCore.Http.Features;
using Microsoft.AspNetCore.Diagnostics;
using System.Net;

var builder = WebApplication.CreateBuilder(args);
var cfg = builder.Configuration;
const int maxMiB = 10;
const long Limit = maxMiB * 1024L * 1024L;
int port = cfg.GetValue("StudyDocs:Port", 5080);
if (port is < 1024 or > 65535) throw new InvalidOperationException("Недопустимый локальный порт.");
// The service must stay on the loopback interface even if ASPNETCORE_URLS is set.
builder.WebHost.ConfigureKestrel(o => {
    o.Listen(IPAddress.Loopback, port);
    o.Limits.MaxRequestBodySize = Limit + 65536;
});
var root = Path.GetFullPath(cfg["Storage:LocalPath"] ?? "data", builder.Environment.ContentRootPath);
var web = Path.GetFullPath(builder.Environment.WebRootPath ?? "wwwroot", builder.Environment.ContentRootPath);
var relative = Path.GetRelativePath(web,root);
if (relative == "." || !(relative.StartsWith(".." + Path.DirectorySeparatorChar) || relative == ".." || Path.IsPathRooted(relative)))
    throw new InvalidOperationException("Данные нельзя сохранять в публичную папку сайта.");
IDocumentStore store = new DiskStore(root);
builder.Services.Configure<FormOptions>(o => { o.MultipartBodyLengthLimit = Limit + 65536; o.ValueLengthLimit = 1024; });
var app = builder.Build();
app.UseExceptionHandler(a => a.Run(async c => {
    var e = c.Features.Get<IExceptionHandlerFeature>()?.Error;
    c.Response.StatusCode = e is BadHttpRequestException b ? b.StatusCode : e is InvalidDataException ? 400 : 503;
    var message = c.Response.StatusCode == 413 ? $"Файл больше {maxMiB} МиБ." : c.Response.StatusCode == 400 ? "Не удалось прочитать форму." : "Хранилище временно недоступно. Попробуйте ещё раз.";
    await c.Response.WriteAsJsonAsync(new { error = message });
}));
app.Use(async (c,next) => {
    // A local application is not accessible from the network and accepts only local host names.
    if (c.Request.Host.Host is not ("127.0.0.1" or "localhost"))
    {
        c.Response.StatusCode = 403; return;
    }
    c.Response.Headers["X-Content-Type-Options"] = "nosniff";
    if (c.Request.Path.StartsWithSegments("/api")) c.Response.Headers.CacheControl = "no-store";
    if (c.Request.Path.StartsWithSegments("/api/documents"))
    {
        if ((HttpMethods.IsPost(c.Request.Method) || HttpMethods.IsDelete(c.Request.Method)) && c.Request.Headers["X-StudyDocs"] != "1")
        { c.Response.StatusCode = 403; await c.Response.WriteAsJsonAsync(new { error="Запрос должен исходить из приложения." }); return; }
    }
    await next();
});
app.UseDefaultFiles();
app.UseStaticFiles();
app.MapGet("/api/health", () => new { status="ok", storageMode="local", maxFileMiB=maxMiB });
app.MapGet("/api/documents", async (CancellationToken ct) => Results.Ok((await store.List(ct)).OrderByDescending(d => d.UploadedAtUtc)));
app.MapPost("/api/documents", async (HttpRequest request, CancellationToken ct) => {
    if (!request.HasFormContentType) return Results.BadRequest(new {error="Нужна форма с файлом."});
    var form = await request.ReadFormAsync(ct);
    var title = form["title"].ToString().Trim(); var type = form["type"].ToString();
    var file = form.Files.GetFile("file");
    if (title.Length is < 1 or > 100) return Results.BadRequest(new {error="Название: от 1 до 100 символов."});
    if (type is not ("Конспект" or "Задание" or "Методичка" or "Другое")) return Results.BadRequest(new {error="Выберите тип документа."});
    if (file == null || form.Files.Count != 1 || file.Length == 0) return Results.BadRequest(new {error="Выберите один непустой файл."});
    if (file.Length > Limit) return Results.Json(new {error=$"Файл больше {maxMiB} МиБ."}, statusCode:413);
    var name = Path.GetFileName(file.FileName.Replace('\\','/')).Trim();
    if (name.Length is < 1 or > 180 || name.Any(char.IsControl)) return Results.BadRequest(new {error="Недопустимое имя файла."});
    if (Path.GetExtension(name).ToLowerInvariant() is not (".pdf" or ".docx" or ".txt")) return Results.BadRequest(new {error="Разрешены только PDF, DOCX и TXT."});
    var d = new StudyDocument(Guid.NewGuid(), title, type, name, DateTimeOffset.UtcNow, file.Length);
    await using var stream = file.OpenReadStream(); await store.Save(d, stream, ct);
    return Results.Created($"/api/documents/{d.Id}/download", d);
});
app.MapGet("/api/documents/{id:guid}/download", async (Guid id, CancellationToken ct) => {
    var file = await store.Download(id, ct);
    return file == null ? Results.NotFound(new {error="Документ не найден."}) :
        Results.File(file.Content, "application/octet-stream", file.Document.FileName);
});
app.MapDelete("/api/documents/{id:guid}", async (Guid id, CancellationToken ct) =>
    await store.Delete(id, ct) ? Results.NoContent() : Results.NotFound(new {error="Документ не найден."}));
app.Run();
