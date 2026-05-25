namespace AssetComplaintHub.API.Models;

public class Employee
{
    public int EmployeeId { get; set; }
    public string FirstName { get; set; } = string.Empty;
    public string LastName { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public string PasswordHash { get; set; } = string.Empty;
    public string Role { get; set; } = "USER";
    public int DepartmentId { get; set; }
    public bool IsActive { get; set; } = true;
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public Department Department { get; set; } = null!;
    public Department? ManagedDepartment { get; set; }
    public ICollection<Asset> AssignedAssets { get; set; } = new List<Asset>();
    public ICollection<Complaint> SubmittedComplaints { get; set; } = new List<Complaint>();
    public ICollection<Complaint> AssignedComplaints { get; set; } = new List<Complaint>();
    public ICollection<ComplaintComment> Comments { get; set; } = new List<ComplaintComment>();
    public ICollection<ComplaintWorkflow> WorkflowChanges { get; set; } = new List<ComplaintWorkflow>();

    public string FullName => $"{FirstName} {LastName}";
}
