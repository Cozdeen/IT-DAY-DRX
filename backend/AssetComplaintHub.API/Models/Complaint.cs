namespace AssetComplaintHub.API.Models;

public class Complaint
{
    public int ComplaintId { get; set; }
    public string Title { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
    public string Priority { get; set; } = "MEDIUM";
    public string Status { get; set; } = "NEW";
    public int AssetId { get; set; }
    public int SubmittedById { get; set; }
    public int? AssignedToId { get; set; }
    public string? Resolution { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;
    public DateTime? ResolvedAt { get; set; }

    public Asset Asset { get; set; } = null!;
    public Employee SubmittedBy { get; set; } = null!;
    public Employee? AssignedTo { get; set; }
    public ICollection<ComplaintComment> Comments { get; set; } = new List<ComplaintComment>();
    public ICollection<ComplaintWorkflow> Workflows { get; set; } = new List<ComplaintWorkflow>();
    public ICollection<ComplaintAttachment> Attachments { get; set; } = new List<ComplaintAttachment>();
}
