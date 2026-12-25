using System.Text.Json;

public record StudyDocument(Guid Id, string Title, string Type, string FileName, DateTimeOffset UploadedAtUtc, long SizeBytes);
public record DownloadedFile(StudyDocument Document, Stream Content);

public interface IDocumentStore
{
    Task<List<StudyDocument>> List(CancellationToken ct);
    Task Save(StudyDocument document, Stream content, CancellationToken ct);
    Task<DownloadedFile?> Download(Guid id, CancellationToken ct);
    Task<bool> Delete(Guid id, CancellationToken ct);
}

// По умолчанию файлы лежат вне wwwroot. В путях используется только GUID.
public class DiskStore(string root) : IDocumentStore
{
    string Meta(Guid id) => Path.Combine(root, $"{id:N}.json");
    string Body(Guid id) => Path.Combine(root, $"{id:N}.bin");

    public async Task<List<StudyDocument>> List(CancellationToken ct)
    {
        Directory.CreateDirectory(root);
        var list = new List<StudyDocument>();
        foreach (var path in Directory.EnumerateFiles(root, "*.json"))
        {
            try
            {
                var item = JsonSerializer.Deserialize<StudyDocument>(await File.ReadAllTextAsync(path, ct));
                if (item != null) list.Add(item);
            }
            catch (FileNotFoundException) { /* Запись удалена параллельным запросом. */ }
        }
        return list;
    }

    public async Task Save(StudyDocument document, Stream content, CancellationToken ct)
    {
        Directory.CreateDirectory(root);
        string body = Body(document.Id), meta = Meta(document.Id);
        try
        {
            await using (var file = File.Create(body)) await content.CopyToAsync(file, ct);
            await File.WriteAllTextAsync(meta + ".tmp", JsonSerializer.Serialize(document), ct);
            File.Move(meta + ".tmp", meta);
        }
        catch { File.Delete(body); File.Delete(meta + ".tmp"); throw; }
    }

    public async Task<DownloadedFile?> Download(Guid id, CancellationToken ct)
    {
        try
        {
            var item = JsonSerializer.Deserialize<StudyDocument>(await File.ReadAllTextAsync(Meta(id), ct));
            return item == null ? null : new(item, new FileStream(Body(id), FileMode.Open, FileAccess.Read, FileShare.Read | FileShare.Delete));
        }
        catch (IOException e) when (e is FileNotFoundException or DirectoryNotFoundException) { return null; }
    }

    public Task<bool> Delete(Guid id, CancellationToken ct)
    {
        if (!File.Exists(Meta(id))) return Task.FromResult(false);
        File.Delete(Meta(id)); File.Delete(Body(id));
        return Task.FromResult(true);
    }
}
