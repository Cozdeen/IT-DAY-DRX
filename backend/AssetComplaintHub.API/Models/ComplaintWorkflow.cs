namespace AssetComplaintHub.API.Models;

public class ComplaintWorkflow
{
    public int WorkflowId { get; set; }
    public int ComplaintId { get; set; }
    public string? OldStatus { get; set; }
    public string NewStatus { get; set; } = string.Empty;
    public int ChangedById { get; set; }
    public string? Comment { get; set; }
    public DateTime ChangedAt { get; set; } = DateTime.UtcNow;

    public Complaint Complaint { get; set; } = null!;
    public Employee ChangedBy { get; set; } = null!;
}
