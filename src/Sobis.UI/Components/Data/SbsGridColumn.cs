using Microsoft.AspNetCore.Components;

namespace Sobis.UI;

/// <summary>
/// Server-side sort request payload raised by <see cref="SbsGrid{TItem}"/>.
/// </summary>
public sealed record SbsGridSort(string Field, bool Descending);

/// <summary>
/// Common contract for <see cref="SbsGrid{TItem}"/> column definitions (both imperative POCO and declarative Razor markup).
/// </summary>
public interface ISbsGridColumn<TItem>
{
    string Caption { get; }
    string Field { get; }
    string Width { get; }
    bool AllowSort { get; }
    bool Printable { get; }
    bool StopRowClick { get; }
    Func<TItem, object?>? ValueGetter { get; }
    RenderFragment? HeaderTemplate { get; }
    RenderFragment<TItem>? Template { get; }
    RenderFragment<TItem>? ChildContent { get; }
    string Align { get; }
    string FooterText { get; }
    SbsGridAggregate FooterAggregate { get; }
    string FooterFormat { get; }
    Func<IReadOnlyList<TItem>, object?>? FooterValueGetter { get; }
    RenderFragment<TItem>? EffectiveTemplate { get; }
}

/// <summary>
/// Lightweight POCO column definition for imperative <see cref="SbsGrid{TItem}.Columns"/> lists.
/// Does not inherit <see cref="ComponentBase"/> or declare <c>[Parameter]</c>, avoiding Blazor BL0005 warnings.
/// </summary>
public class SbsGridColumnDef<TItem> : ISbsGridColumn<TItem>
{
    public string Caption { get; set; } = string.Empty;
    public string Field { get; set; } = string.Empty;
    public string Width { get; set; } = string.Empty;
    public bool AllowSort { get; set; } = true;
    public bool Printable { get; set; } = true;
    public bool StopRowClick { get; set; }
    public Func<TItem, object?>? ValueGetter { get; set; }
    public RenderFragment? HeaderTemplate { get; set; }
    public RenderFragment<TItem>? Template { get; set; }
    public RenderFragment<TItem>? ChildContent { get; set; }
    public string Align { get; set; } = "left";
    public string FooterText { get; set; } = string.Empty;
    public SbsGridAggregate FooterAggregate { get; set; } = SbsGridAggregate.None;
    public string FooterFormat { get; set; } = string.Empty;
    public Func<IReadOnlyList<TItem>, object?>? FooterValueGetter { get; set; }
    public RenderFragment<TItem>? EffectiveTemplate => Template ?? ChildContent;
}

/// <summary>
/// Declarative Razor markup column component for <see cref="SbsGrid{TItem}"/>
/// (<c>&lt;SbsGridColumn TItem="T" Field="..." Caption="..." /&gt;</c>).
/// For C# code-behind lists, prefer <see cref="SbsGridColumnDef{TItem}"/>.
/// </summary>
public class SbsGridColumn<TItem> : ComponentBase, IDisposable, ISbsGridColumn<TItem>
{
    [CascadingParameter] internal SbsGrid<TItem>? ParentGrid { get; set; }

    [Parameter] public string Caption { get; set; } = string.Empty;
    [Parameter] public string Field { get; set; } = string.Empty;
    [Parameter] public string Width { get; set; } = string.Empty;
    [Parameter] public bool AllowSort { get; set; } = true;
    [Parameter] public bool Printable { get; set; } = true;
    [Parameter] public bool StopRowClick { get; set; }
    [Parameter] public Func<TItem, object?>? ValueGetter { get; set; }
    [Parameter] public RenderFragment? HeaderTemplate { get; set; }
    [Parameter] public RenderFragment<TItem>? Template { get; set; }
    [Parameter] public RenderFragment<TItem>? ChildContent { get; set; }
    [Parameter] public string Align { get; set; } = "left";
    [Parameter] public string FooterText { get; set; } = string.Empty;
    [Parameter] public SbsGridAggregate FooterAggregate { get; set; } = SbsGridAggregate.None;
    [Parameter] public string FooterFormat { get; set; } = string.Empty;
    [Parameter] public Func<IReadOnlyList<TItem>, object?>? FooterValueGetter { get; set; }

    private bool _hasSnapshot;
    private (string Caption, string Field, string Width, bool AllowSort, bool Printable, bool StopRowClick, string Align, string FooterText, SbsGridAggregate FooterAggregate, string FooterFormat) _lastSnapshot;

    public RenderFragment<TItem>? EffectiveTemplate => Template ?? ChildContent;

    protected override void OnInitialized()
    {
        ParentGrid?.RegisterColumn(this);
    }

    protected override void OnParametersSet()
    {
        var current = (Caption, Field, Width, AllowSort, Printable, StopRowClick, Align, FooterText, FooterAggregate, FooterFormat);
        if (!_hasSnapshot)
        {
            _lastSnapshot = current;
            _hasSnapshot = true;
            return;
        }

        if (!EqualityComparer<(string, string, string, bool, bool, bool, string, string, SbsGridAggregate, string)>.Default.Equals(_lastSnapshot, current))
        {
            _lastSnapshot = current;
            ParentGrid?.NotifyColumnChanged();
        }
    }

    public void Dispose()
    {
        ParentGrid?.UnregisterColumn(this);
    }
}
