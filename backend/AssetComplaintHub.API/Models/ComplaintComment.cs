namespace AssetComplaintHub.API.Models;

public class ComplaintComment
{
    public int CommentId { get; set; }
    public int ComplaintId { get; set; }
    public int AuthorId { get; set; }
    public string Content { get; set; } = string.Empty;
    public bool IsInternal { get; set; } = false;
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public Complaint Complaint { get; set; } = null!;
    public Employee Author { get; set; } = null!;
}
