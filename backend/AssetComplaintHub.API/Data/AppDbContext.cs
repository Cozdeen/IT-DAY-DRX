using AssetComplaintHub.API.Models;
using Microsoft.EntityFrameworkCore;

namespace AssetComplaintHub.API.Data;

public class AppDbContext(DbContextOptions<AppDbContext> options) : DbContext(options)
{
    public DbSet<Department> Departments => Set<Department>();
    public DbSet<Employee> Employees => Set<Employee>();
    public DbSet<Asset> Assets => Set<Asset>();
    public DbSet<Complaint> Complaints => Set<Complaint>();
    public DbSet<ComplaintComment> ComplaintComments => Set<ComplaintComment>();
    public DbSet<ComplaintWorkflow> ComplaintWorkflows => Set<ComplaintWorkflow>();
    public DbSet<ComplaintAttachment> ComplaintAttachments => Set<ComplaintAttachment>();

    protected override void OnModelCreating(ModelBuilder mb)
    {
        mb.Entity<Department>(e =>
        {
            e.ToTable("DEPARTMENT");
            e.HasKey(d => d.DepartmentId);
            e.Property(d => d.Name).HasMaxLength(100).IsRequired();
            e.Property(d => d.Description).HasMaxLength(500);

            e.HasOne(d => d.Responsible)
             .WithOne(emp => emp.ManagedDepartment)
             .HasForeignKey<Department>(d => d.ResponsibleId)
             .IsRequired(false)
             .OnDelete(DeleteBehavior.NoAction);

            e.HasMany(d => d.Employees)
             .WithOne(emp => emp.Department)
             .HasForeignKey(emp => emp.DepartmentId)
             .OnDelete(DeleteBehavior.Restrict);

            e.HasMany(d => d.Assets)
             .WithOne(a => a.Department)
             .HasForeignKey(a => a.DepartmentId)
             .OnDelete(DeleteBehavior.SetNull);
        });

        mb.Entity<Employee>(e =>
        {
            e.ToTable("EMPLOYEE");
            e.HasKey(emp => emp.EmployeeId);
            e.HasIndex(emp => emp.Email).IsUnique();
            e.Property(emp => emp.FirstName).HasMaxLength(100).IsRequired();
            e.Property(emp => emp.LastName).HasMaxLength(100).IsRequired();
            e.Property(emp => emp.Email).HasMaxLength(255).IsRequired();
            e.Property(emp => emp.PasswordHash).HasMaxLength(512).IsRequired();
            e.Property(emp => emp.Role).HasMaxLength(50).HasDefaultValue("USER");

            e.HasMany(emp => emp.SubmittedComplaints)
             .WithOne(c => c.SubmittedBy)
             .HasForeignKey(c => c.SubmittedById)
             .OnDelete(DeleteBehavior.Restrict);

            e.HasMany(emp => emp.AssignedComplaints)
             .WithOne(c => c.AssignedTo)
             .HasForeignKey(c => c.AssignedToId)
             .OnDelete(DeleteBehavior.NoAction);

            e.HasMany(emp => emp.AssignedAssets)
             .WithOne(a => a.AssignedTo)
             .HasForeignKey(a => a.AssignedToId)
             .OnDelete(DeleteBehavior.SetNull);
        });

        mb.Entity<Asset>(e =>
        {
            e.ToTable("ASSET");
            e.HasKey(a => a.AssetId);
            e.HasIndex(a => a.AssetTag).IsUnique();
            e.Property(a => a.Name).HasMaxLength(200).IsRequired();
            e.Property(a => a.AssetTag).HasMaxLength(100).IsRequired();
            e.Property(a => a.Type).HasMaxLength(100).IsRequired();
            e.Property(a => a.SerialNumber).HasMaxLength(200);
            e.Property(a => a.Status).HasMaxLength(50).HasDefaultValue("ACTIVE");
            e.Property(a => a.Description).HasMaxLength(1000);

            e.HasMany(a => a.Complaints)
             .WithOne(c => c.Asset)
             .HasForeignKey(c => c.AssetId)
             .OnDelete(DeleteBehavior.Restrict);
        });

        mb.Entity<Complaint>(e =>
        {
            e.ToTable("COMPLAINT");
            e.HasKey(c => c.ComplaintId);
            e.Property(c => c.Title).HasMaxLength(300).IsRequired();
            e.Property(c => c.Description).HasMaxLength(2000).IsRequired();
            e.Property(c => c.Priority).HasMaxLength(50).HasDefaultValue("MEDIUM");
            e.Property(c => c.Status).HasMaxLength(50).HasDefaultValue("NEW");
            e.Property(c => c.Resolution).HasMaxLength(2000);

            e.HasMany(c => c.Comments)
             .WithOne(cc => cc.Complaint)
             .HasForeignKey(cc => cc.ComplaintId)
             .OnDelete(DeleteBehavior.Cascade);

            e.HasMany(c => c.Workflows)
             .WithOne(wf => wf.Complaint)
             .HasForeignKey(wf => wf.ComplaintId)
             .OnDelete(DeleteBehavior.Cascade);
        });

        mb.Entity<ComplaintComment>(e =>
        {
            e.ToTable("COMPLAINT_COMMENT");
            e.HasKey(cc => cc.CommentId);
            e.Property(cc => cc.Content).HasMaxLength(2000).IsRequired();

            e.HasOne(cc => cc.Author)
             .WithMany(emp => emp.Comments)
             .HasForeignKey(cc => cc.AuthorId)
             .OnDelete(DeleteBehavior.Restrict);
        });

        mb.Entity<ComplaintWorkflow>(e =>
        {
            e.ToTable("COMPLAINT_WORKFLOW");
            e.HasKey(wf => wf.WorkflowId);
            e.Property(wf => wf.OldStatus).HasMaxLength(50);
            e.Property(wf => wf.NewStatus).HasMaxLength(50).IsRequired();
            e.Property(wf => wf.Comment).HasMaxLength(1000);

            e.HasOne(wf => wf.ChangedBy)
             .WithMany(emp => emp.WorkflowChanges)
             .HasForeignKey(wf => wf.ChangedById)
             .OnDelete(DeleteBehavior.Restrict);
        });

        mb.Entity<ComplaintAttachment>(e =>
        {
            e.ToTable("COMPLAINT_ATTACHMENT");
            e.HasKey(a => a.AttachmentId);
            e.Property(a => a.FileName).HasMaxLength(500).IsRequired();
            e.Property(a => a.FilePath).HasMaxLength(1000).IsRequired();
            e.Property(a => a.ContentType).HasMaxLength(200).IsRequired();
            e.Property(a => a.FileSize).IsRequired();

            e.HasOne(a => a.Complaint)
             .WithMany(c => c.Attachments)
             .HasForeignKey(a => a.ComplaintId)
             .OnDelete(DeleteBehavior.Cascade);

            e.HasOne(a => a.UploadedBy)
             .WithMany()
             .HasForeignKey(a => a.UploadedById)
             .OnDelete(DeleteBehavior.Restrict);
        });
    }
}
