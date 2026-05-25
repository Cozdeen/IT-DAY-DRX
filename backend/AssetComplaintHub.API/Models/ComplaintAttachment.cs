namespace AssetComplaintHub.API.Models;

public class ComplaintAttachment
{
    public int AttachmentId { get; set; }
    public int ComplaintId { get; set; }
    public string FileName { get; set; } = string.Empty;
    public string FilePath { get; set; } = string.Empty;
    public long FileSize { get; set; }
    public string ContentType { get; set; } = string.Empty;
    public int UploadedById { get; set; }
    public DateTime UploadedAt { get; set; } = DateTime.UtcNow;

    public Complaint Complaint { get; set; } = null!;
    public Employee UploadedBy { get; set; } = null!;
}
