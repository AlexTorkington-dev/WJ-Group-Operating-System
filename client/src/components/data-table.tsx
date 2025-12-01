import { useState, useMemo, useCallback } from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import {
  ChevronDown,
  ChevronUp,
  ChevronsUpDown,
  Search,
  SlidersHorizontal,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Inbox,
} from "lucide-react";
import { cn } from "@/lib/utils";

export interface DataTableColumn<T> {
  id: string;
  header: string;
  accessorKey?: keyof T;
  accessorFn?: (row: T) => unknown;
  cell?: (row: T) => React.ReactNode;
  sortable?: boolean;
  hiddenByDefault?: boolean;
  minWidth?: string;
  className?: string;
}

export interface DataTableProps<T> {
  data: T[];
  columns: DataTableColumn<T>[];
  isLoading?: boolean;
  emptyMessage?: string;
  emptyIcon?: React.ReactNode;
  searchPlaceholder?: string;
  searchKeys?: (keyof T)[];
  pageSize?: number;
  pageSizeOptions?: number[];
  onRowClick?: (row: T) => void;
  getRowId?: (row: T) => string;
  testIdPrefix?: string;
}

type SortDirection = "asc" | "desc" | null;

interface SortState {
  columnId: string | null;
  direction: SortDirection;
}

export function DataTable<T extends Record<string, unknown>>({
  data,
  columns,
  isLoading = false,
  emptyMessage = "No data available",
  emptyIcon,
  searchPlaceholder = "Search...",
  searchKeys,
  pageSize: initialPageSize = 10,
  pageSizeOptions = [5, 10, 20, 50],
  onRowClick,
  getRowId,
  testIdPrefix = "datatable",
}: DataTableProps<T>) {
  const [searchQuery, setSearchQuery] = useState("");
  const [sortState, setSortState] = useState<SortState>({
    columnId: null,
    direction: null,
  });
  const [visibleColumns, setVisibleColumns] = useState<Set<string>>(() => {
    const visible = new Set<string>();
    columns.forEach((col) => {
      if (!col.hiddenByDefault) {
        visible.add(col.id);
      }
    });
    return visible;
  });
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(initialPageSize);

  const getCellValue = useCallback(
    (row: T, column: DataTableColumn<T>): unknown => {
      if (column.accessorFn) {
        return column.accessorFn(row);
      }
      if (column.accessorKey) {
        return row[column.accessorKey];
      }
      return null;
    },
    []
  );

  const filteredData = useMemo(() => {
    if (!searchQuery.trim()) return data;

    const query = searchQuery.toLowerCase();
    return data.filter((row) => {
      if (searchKeys && searchKeys.length > 0) {
        return searchKeys.some((key) => {
          const value = row[key];
          return String(value ?? "")
            .toLowerCase()
            .includes(query);
        });
      }
      return columns.some((col) => {
        const value = getCellValue(row, col);
        return String(value ?? "")
          .toLowerCase()
          .includes(query);
      });
    });
  }, [data, searchQuery, searchKeys, columns, getCellValue]);

  const sortedData = useMemo(() => {
    if (!sortState.columnId || !sortState.direction) return filteredData;

    const column = columns.find((col) => col.id === sortState.columnId);
    if (!column) return filteredData;

    return [...filteredData].sort((a, b) => {
      const aValue = getCellValue(a, column);
      const bValue = getCellValue(b, column);

      if (aValue === null || aValue === undefined) return 1;
      if (bValue === null || bValue === undefined) return -1;

      let comparison = 0;
      if (typeof aValue === "number" && typeof bValue === "number") {
        comparison = aValue - bValue;
      } else if (aValue instanceof Date && bValue instanceof Date) {
        comparison = aValue.getTime() - bValue.getTime();
      } else {
        comparison = String(aValue).localeCompare(String(bValue));
      }

      return sortState.direction === "asc" ? comparison : -comparison;
    });
  }, [filteredData, sortState, columns, getCellValue]);

  const totalPages = Math.ceil(sortedData.length / pageSize);
  const paginatedData = useMemo(() => {
    const startIndex = (currentPage - 1) * pageSize;
    return sortedData.slice(startIndex, startIndex + pageSize);
  }, [sortedData, currentPage, pageSize]);

  const handleSort = (columnId: string) => {
    setSortState((prev) => {
      if (prev.columnId !== columnId) {
        return { columnId, direction: "asc" };
      }
      if (prev.direction === "asc") {
        return { columnId, direction: "desc" };
      }
      if (prev.direction === "desc") {
        return { columnId: null, direction: null };
      }
      return { columnId, direction: "asc" };
    });
  };

  const toggleColumnVisibility = (columnId: string) => {
    setVisibleColumns((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(columnId)) {
        newSet.delete(columnId);
      } else {
        newSet.add(columnId);
      }
      return newSet;
    });
  };

  const visibleColumnsList = columns.filter((col) =>
    visibleColumns.has(col.id)
  );

  const handlePageChange = (page: number) => {
    setCurrentPage(Math.max(1, Math.min(page, totalPages)));
  };

  const handlePageSizeChange = (newSize: string) => {
    setPageSize(Number(newSize));
    setCurrentPage(1);
  };

  const getSortIcon = (columnId: string) => {
    if (sortState.columnId !== columnId) {
      return <ChevronsUpDown className="h-4 w-4 text-muted-foreground" />;
    }
    if (sortState.direction === "asc") {
      return <ChevronUp className="h-4 w-4" />;
    }
    return <ChevronDown className="h-4 w-4" />;
  };

  const getRowTestId = (row: T, index: number) => {
    if (getRowId) {
      return `${testIdPrefix}-row-${getRowId(row)}`;
    }
    return `${testIdPrefix}-row-${index}`;
  };

  if (isLoading) {
    return (
      <div className="space-y-4" data-testid={`${testIdPrefix}-loading`}>
        <div className="flex flex-col sm:flex-row gap-3 justify-between">
          <Skeleton className="h-9 w-full sm:w-64" />
          <Skeleton className="h-9 w-full sm:w-32" />
        </div>
        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                {columns.slice(0, 4).map((col, i) => (
                  <TableHead key={i}>
                    <Skeleton className="h-4 w-20" />
                  </TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {Array.from({ length: 5 }).map((_, rowIndex) => (
                <TableRow key={rowIndex}>
                  {columns.slice(0, 4).map((_, colIndex) => (
                    <TableCell key={colIndex}>
                      <Skeleton className="h-4 w-full" />
                    </TableCell>
                  ))}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4" data-testid={`${testIdPrefix}-container`}>
      <div className="flex flex-col sm:flex-row gap-3 justify-between">
        <div className="relative flex-1 sm:max-w-sm">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder={searchPlaceholder}
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setCurrentPage(1);
            }}
            className="pl-10"
            data-testid={`${testIdPrefix}-search-input`}
          />
        </div>

        <Popover>
          <PopoverTrigger asChild>
            <Button
              variant="outline"
              size="default"
              data-testid={`${testIdPrefix}-column-toggle`}
            >
              <SlidersHorizontal className="h-4 w-4 mr-2" />
              Columns
            </Button>
          </PopoverTrigger>
          <PopoverContent align="end" className="w-56">
            <div className="space-y-2">
              <p className="text-sm font-medium mb-3">Toggle columns</p>
              {columns.map((column) => (
                <label
                  key={column.id}
                  className="flex items-center gap-2 cursor-pointer hover-elevate rounded px-2 py-1.5"
                >
                  <Checkbox
                    checked={visibleColumns.has(column.id)}
                    onCheckedChange={() => toggleColumnVisibility(column.id)}
                    data-testid={`${testIdPrefix}-column-toggle-${column.id}`}
                  />
                  <span className="text-sm">{column.header}</span>
                </label>
              ))}
            </div>
          </PopoverContent>
        </Popover>
      </div>

      {sortedData.length === 0 ? (
        <div
          className="flex flex-col items-center justify-center py-12 border rounded-md bg-card"
          data-testid={`${testIdPrefix}-empty-state`}
        >
          {emptyIcon || (
            <Inbox className="h-12 w-12 text-muted-foreground mb-4" />
          )}
          <p className="text-sm text-muted-foreground">{emptyMessage}</p>
        </div>
      ) : (
        <>
          <div className="rounded-md border overflow-hidden">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    {visibleColumnsList.map((column) => (
                      <TableHead
                        key={column.id}
                        className={cn(
                          column.sortable !== false && "cursor-pointer select-none",
                          column.className
                        )}
                        style={{
                          minWidth: column.minWidth,
                        }}
                        onClick={() => {
                          if (column.sortable !== false) {
                            handleSort(column.id);
                          }
                        }}
                        data-testid={`${testIdPrefix}-header-${column.id}`}
                      >
                        <div className="flex items-center gap-2">
                          <span>{column.header}</span>
                          {column.sortable !== false && getSortIcon(column.id)}
                        </div>
                      </TableHead>
                    ))}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {paginatedData.map((row, index) => (
                    <TableRow
                      key={getRowId ? getRowId(row) : index}
                      className={cn(
                        "transition-all-normal",
                        onRowClick && "cursor-pointer"
                      )}
                      onClick={() => onRowClick?.(row)}
                      data-testid={getRowTestId(row, index)}
                    >
                      {visibleColumnsList.map((column) => (
                        <TableCell
                          key={column.id}
                          className={column.className}
                          data-testid={`${testIdPrefix}-cell-${column.id}-${index}`}
                        >
                          {column.cell
                            ? column.cell(row)
                            : String(getCellValue(row, column) ?? "")}
                        </TableCell>
                      ))}
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <span>Showing</span>
              <Select
                value={String(pageSize)}
                onValueChange={handlePageSizeChange}
              >
                <SelectTrigger
                  className="w-16 h-8"
                  data-testid={`${testIdPrefix}-page-size-select`}
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {pageSizeOptions.map((size) => (
                    <SelectItem key={size} value={String(size)}>
                      {size}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <span>
                of {sortedData.length} {sortedData.length === 1 ? "item" : "items"}
              </span>
            </div>

            <div className="flex items-center gap-1">
              <Button
                variant="outline"
                size="icon"
                onClick={() => handlePageChange(1)}
                disabled={currentPage === 1}
                data-testid={`${testIdPrefix}-first-page`}
              >
                <ChevronsLeft className="h-4 w-4" />
              </Button>
              <Button
                variant="outline"
                size="icon"
                onClick={() => handlePageChange(currentPage - 1)}
                disabled={currentPage === 1}
                data-testid={`${testIdPrefix}-prev-page`}
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <span
                className="px-3 text-sm"
                data-testid={`${testIdPrefix}-page-info`}
              >
                Page {currentPage} of {totalPages || 1}
              </span>
              <Button
                variant="outline"
                size="icon"
                onClick={() => handlePageChange(currentPage + 1)}
                disabled={currentPage >= totalPages}
                data-testid={`${testIdPrefix}-next-page`}
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
              <Button
                variant="outline"
                size="icon"
                onClick={() => handlePageChange(totalPages)}
                disabled={currentPage >= totalPages}
                data-testid={`${testIdPrefix}-last-page`}
              >
                <ChevronsRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
