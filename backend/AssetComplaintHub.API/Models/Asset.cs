namespace AssetComplaintHub.API.Models;

public class Asset
{
    public int AssetId { get; set; }
    public string Name { get; set; } = string.Empty;
    public string AssetTag { get; set; } = string.Empty;
    public string Type { get; set; } = string.Empty;
    public string? SerialNumber { get; set; }
    public DateOnly? PurchaseDate { get; set; }
    public int? AssignedToId { get; set; }
    public int? DepartmentId { get; set; }
    public string Status { get; set; } = "ACTIVE";
    public string? Description { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public Employee? AssignedTo { get; set; }
    public Department? Department { get; set; }
    public ICollection<Complaint> Complaints { get; set; } = new List<Complaint>();
}
