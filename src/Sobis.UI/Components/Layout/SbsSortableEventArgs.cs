namespace Sobis.UI;

/// <summary>
/// Describes a completed reorder raised by <see cref="SbsSortable{TItem}"/>.
/// </summary>
/// <typeparam name="TItem">The item type.</typeparam>
/// <param name="Items">All items in their new order (a fresh list; the source list is not mutated).</param>
/// <param name="OldIndex">The index the moved item came from.</param>
/// <param name="NewIndex">The index the moved item was placed at.</param>
public sealed record SbsSortableEventArgs<TItem>(IReadOnlyList<TItem> Items, int OldIndex, int NewIndex);
