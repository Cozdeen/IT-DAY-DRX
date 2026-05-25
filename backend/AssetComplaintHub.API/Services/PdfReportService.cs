using AssetComplaintHub.API.Models;
using QuestPDF.Fluent;
using QuestPDF.Helpers;
using QuestPDF.Infrastructure;

namespace AssetComplaintHub.API.Services;

public class PdfReportService
{
    private static readonly Dictionary<string, string> StatusColors = new()
    {
        ["NEW"]         = "#6366f1",
        ["IN_REVIEW"]   = "#f59e0b",
        ["IN_PROGRESS"] = "#3b82f6",
        ["RESOLVED"]    = "#10b981",
        ["CLOSED"]      = "#6b7280",
        ["REJECTED"]    = "#ef4444",
    };

    private static readonly Dictionary<string, string> PriorityColors = new()
    {
        ["LOW"]      = "#10b981",
        ["MEDIUM"]   = "#f59e0b",
        ["HIGH"]     = "#f97316",
        ["CRITICAL"] = "#ef4444",
    };

    public byte[] GenerateComplaintsReport(List<Complaint> complaints, string filterLabel)
    {
        var openCount     = complaints.Count(c => c.Status is "NEW" or "IN_REVIEW" or "IN_PROGRESS");
        var resolvedCount = complaints.Count(c => c.Status is "RESOLVED" or "CLOSED");
        var rejectedCount = complaints.Count(c => c.Status == "REJECTED");

        var doc = Document.Create(container =>
        {
            container.Page(page =>
            {
                page.Size(PageSizes.A4.Landscape());
                page.Margin(30);
                page.DefaultTextStyle(x => x.FontSize(9).FontFamily("Arial"));

                page.Header().Element(ComposeHeader);
                page.Content().Element(content => ComposeContent(content, complaints, filterLabel, openCount, resolvedCount, rejectedCount));
                page.Footer().Element(ComposeFooter);
            });
        });

        return doc.GeneratePdf();
    }

    private void ComposeHeader(IContainer container)
    {
        container
            .BorderBottom(2).BorderColor("#1e3a5f")
            .PaddingBottom(12)
            .Row(row =>
            {
                row.RelativeItem(2).Column(col =>
                {
                    col.Item().Width(120).Height(40)
                        .Background("#1e3a5f")
                        .AlignCenter().AlignMiddle()
                        .Text("DRAXLMAIER")
                        .FontSize(11).Bold().FontColor(Colors.White);

                    col.Item().PaddingTop(4)
                        .Text("Asset Complaint Management System")
                        .FontSize(8).FontColor("#64748b");
                });

                row.RelativeItem(3).AlignCenter().Column(col =>
                {
                    col.Item()
                        .Text("COMPLAINT REPORT")
                        .FontSize(20).Bold().FontColor("#1e3a5f");
                    col.Item().AlignCenter()
                        .Text("DRAXLMAIER GROUP — IT Department")
                        .FontSize(9).FontColor("#64748b");
                });

                row.RelativeItem(2).AlignRight().Column(col =>
                {
                    col.Item().Text($"Generated: {DateTime.Now:dd MMM yyyy HH:mm}").FontSize(8).FontColor("#64748b");
                    col.Item().Text($"Report date: {DateTime.Now:dd/MM/yyyy}").FontSize(8).FontColor("#64748b");
                    col.Item().PaddingTop(4)
                        .Background("#f1f5f9").Padding(4)
                        .Text("CONFIDENTIAL").FontSize(7).Bold().FontColor("#94a3b8").LetterSpacing(1);
                });
            });
    }

    private void ComposeContent(IContainer container, List<Complaint> complaints, string filterLabel,
        int openCount, int resolvedCount, int rejectedCount)
    {
        container.Column(col =>
        {
            col.Spacing(16);

            col.Item().PaddingTop(8)
                .Background("#f8fafc").BorderLeft(3).BorderColor("#1e3a5f")
                .Padding(8)
                .Text($"Filter: {filterLabel} | Total records: {complaints.Count}")
                .FontSize(9).FontColor("#334155");

            col.Item().Column(summary =>
            {
                summary.Item()
                    .Text("EXECUTIVE SUMMARY")
                    .FontSize(12).Bold().FontColor("#1e3a5f");

                summary.Item().PaddingTop(8).Row(row =>
                {
                    StatBox(row.RelativeItem(), "OPEN", openCount.ToString(), "#3b82f6", "#eff6ff");
                    row.ConstantItem(12);
                    StatBox(row.RelativeItem(), "RESOLVED / CLOSED", resolvedCount.ToString(), "#10b981", "#f0fdf4");
                    row.ConstantItem(12);
                    StatBox(row.RelativeItem(), "REJECTED", rejectedCount.ToString(), "#ef4444", "#fef2f2");
                    row.ConstantItem(12);
                    StatBox(row.RelativeItem(), "TOTAL", complaints.Count.ToString(), "#1e3a5f", "#f1f5f9");
                });
            });

            if (!complaints.Any())
            {
                col.Item().AlignCenter().Padding(40)
                    .Text("No complaints match the selected filters.")
                    .FontSize(11).FontColor("#94a3b8").Italic();
                return;
            }

            col.Item().Column(tbl =>
            {
                tbl.Item()
                    .Text("COMPLAINTS DETAIL")
                    .FontSize(12).Bold().FontColor("#1e3a5f");

                tbl.Item().PaddingTop(8).Table(table =>
                {
                    table.ColumnsDefinition(cols =>
                    {
                        cols.ConstantColumn(35);  // ID
                        cols.RelativeColumn(3);   // Title
                        cols.RelativeColumn(2);   // Asset
                        cols.RelativeColumn(2);   // Department
                        cols.RelativeColumn(2);   // Submitted By
                        cols.ConstantColumn(65);  // Priority
                        cols.ConstantColumn(75);  // Status
                        cols.ConstantColumn(65);  // Date
                    });

                    TableHeaderCell(table, "#");
                    TableHeaderCell(table, "Title");
                    TableHeaderCell(table, "Asset");
                    TableHeaderCell(table, "Department");
                    TableHeaderCell(table, "Submitted By");
                    TableHeaderCell(table, "Priority");
                    TableHeaderCell(table, "Status");
                    TableHeaderCell(table, "Date");

                    for (var i = 0; i < complaints.Count; i++)
                    {
                        var c = complaints[i];
                        var bg = i % 2 == 0 ? "#ffffff" : "#f8fafc";
                        var statusColor = StatusColors.GetValueOrDefault(c.Status, "#6b7280");
                        var priorityColor = PriorityColors.GetValueOrDefault(c.Priority, "#f59e0b");

                        TableCell(table, bg, c.ComplaintId.ToString(), false);
                        TableCell(table, bg, c.Title.Length > 50 ? c.Title[..47] + "..." : c.Title, false);
                        TableCell(table, bg, c.Asset?.AssetTag ?? "N/A", false);
                        TableCell(table, bg, c.Asset?.Department?.Name ?? "N/A", false);
                        TableCell(table, bg, c.SubmittedBy?.FullName ?? "N/A", false);

                        table.Cell().Background(bg).PaddingVertical(4).PaddingHorizontal(3)
                            .AlignCenter().AlignMiddle()
                            .Background(priorityColor + "20").Padding(3)
                            .Text(c.Priority).FontSize(7.5f).Bold().FontColor(priorityColor);

                        table.Cell().Background(bg).PaddingVertical(4).PaddingHorizontal(3)
                            .AlignCenter().AlignMiddle()
                            .Background(statusColor + "20").Padding(3)
                            .Text(c.Status.Replace("_", " ")).FontSize(7.5f).Bold().FontColor(statusColor);

                        TableCell(table, bg, c.CreatedAt.ToString("dd/MM/yyyy"), false);
                    }
                });
            });
        });
    }

    private static void StatBox(IContainer item, string label, string value, string color, string bg)
    {
        item.Background(bg)
            .Border(1).BorderColor(color + "40")
            .Padding(14)
            .Column(col =>
            {
                col.Item().Text(value).FontSize(28).Bold().FontColor(color);
                col.Item().Text(label).FontSize(8).FontColor("#64748b").Bold().LetterSpacing(0.5f);
            });
    }

    private static void TableHeaderCell(TableDescriptor table, string text)
    {
        table.Cell()
            .Background("#1e3a5f").Padding(6)
            .Text(text).FontSize(8).Bold().FontColor(Colors.White);
    }

    private static void TableCell(TableDescriptor table, string bg, string text, bool bold)
    {
        table.Cell()
            .Background(bg).PaddingVertical(4).PaddingHorizontal(3).BorderBottom(0.5f).BorderColor("#e2e8f0")
            .Text(text).FontSize(8).FontColor("#374151");
    }

    private void ComposeFooter(IContainer container)
    {
        container
            .BorderTop(1).BorderColor("#e2e8f0")
            .PaddingTop(8)
            .Row(row =>
            {
                row.RelativeItem().Text("DRAXLMAIER GROUP | Asset Complaint Hub | Confidential Document")
                    .FontSize(7).FontColor("#94a3b8");
                row.RelativeItem().AlignRight()
                    .Text(text =>
                    {
                        text.Span("Page ").FontSize(7).FontColor("#94a3b8");
                        text.CurrentPageNumber().FontSize(7).FontColor("#94a3b8");
                        text.Span(" of ").FontSize(7).FontColor("#94a3b8");
                        text.TotalPages().FontSize(7).FontColor("#94a3b8");
                    });
            });
    }
}
