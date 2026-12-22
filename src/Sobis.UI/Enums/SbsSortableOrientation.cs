namespace Sobis.UI;

/// <summary>
/// Layout direction for <see cref="SbsSortable{TItem}"/>.
/// </summary>
public enum SbsSortableOrientation
{
    Vertical,
    Horizontal
}

public static class SbsSortableOrientationExtensions
{
    public static string ToCss(this SbsSortableOrientation orientation) => orientation switch
    {
        SbsSortableOrientation.Horizontal => "horizontal",
        _ => "vertical"
    };
}
