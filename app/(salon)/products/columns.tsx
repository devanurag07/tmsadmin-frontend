"use client"

import { useLocale, useTranslations } from "next-intl";

function LocalDate({ value }: { value: unknown }) {
  const locale = useLocale();
  const d = new Date(value as string);
  return <div>{Number.isNaN(d.getTime()) ? String(value ?? "") : d.toLocaleDateString(locale)}</div>;
}
import { ColumnDef } from "@tanstack/react-table"
import { ArrowUpDown, MoreHorizontal } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Badge } from "@/components/ui/badge"
import { Checkbox } from "@/components/ui/checkbox"
import { delete_product } from "@/lib/api/products/delete_product"
import { toast } from "sonner"
import Image from "next/image"
import { cn } from "@/lib/utils"

export type Product = {
    id: number
    name: string
    brand: string
    description: string
    image: string | null
    gender: string
    quantity: string
    is_active: boolean
    created_at: string
    updated_at: string
    category: number
    sub_category: number | null
    price: number
    product_type: "skin" | "hair"
}

export function ProductActionsMenu({
    product,
    onProductDeleted,
    setOpenEdit,
    setEditProduct,
    triggerClassName,
}: {
    product: Product
    onProductDeleted: () => void
    setOpenEdit: React.Dispatch<React.SetStateAction<boolean>>
    setEditProduct: React.Dispatch<React.SetStateAction<Product | null>>
    triggerClassName?: string
}) {
  const t = useTranslations();
    return (
        <DropdownMenu>
            <DropdownMenuTrigger asChild>
                <Button
                    variant="ghost"
                    className={cn("h-8 w-8 p-0 touch-manipulation", triggerClassName)}
                >
                    <span className="sr-only">{t("productsColumns.openMenu")}</span>
                    <MoreHorizontal className="h-4 w-4" />
                </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
                <DropdownMenuLabel>{t("productsColumns.actions")}</DropdownMenuLabel>
                <DropdownMenuItem
                    onClick={() => navigator.clipboard.writeText(product.id.toString())}
                >
                    {t("productsColumns.copyProductId")}
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem>{t("productsColumns.viewDetails")}</DropdownMenuItem>
                <DropdownMenuItem
                    onClick={() => {
                        setEditProduct(product)
                        setOpenEdit(true)
                    }}
                >
                    {t("productsColumns.editProduct")}
                </DropdownMenuItem>
                <DropdownMenuItem
                    onClick={async () => {
                        const response = await delete_product(product.id)
                        if (response.success) {
                            toast.success(t("toasts.deletedProductSuccessfully"))
                            onProductDeleted()
                        }
                    }}
                >
                    {t("productsColumns.deleteProduct")}
                </DropdownMenuItem>
            </DropdownMenuContent>
        </DropdownMenu>
    )
}


export const getProductColumns = ({
    onProductDeleted,
    setOpenEdit,
    setEditProduct,
    t,
}:
    {
        t: ReturnType<typeof useTranslations<never>>
        onProductDeleted: () => void
        setOpenEdit: React.Dispatch<React.SetStateAction<boolean>>,
        setEditProduct: React.Dispatch<React.SetStateAction<Product | null>>,
    }) => {
    const columns: ColumnDef<Product>[] = [
        {
            id: "select",
            header: ({ table }) => (
                <Checkbox
                    checked={
                        table.getIsAllPageRowsSelected() ||
                        (table.getIsSomePageRowsSelected() && "indeterminate")
                    }
                    onCheckedChange={(value) => table.toggleAllPageRowsSelected(!!value)}
                    aria-label={t("productsColumns.selectAll")}
                />
            ),
            cell: ({ row }) => (
                <Checkbox
                    checked={row.getIsSelected()}
                    onCheckedChange={(value) => row.toggleSelected(!!value)}
                    aria-label={t("productsColumns.selectRow")}
                />
            ),
            enableSorting: false,
            enableHiding: false,
        },
        {
            accessorKey: "id",
            header: ({ column }) => {
                return (
                    <Button
                        variant="ghost"
                        onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
                    >
                        {t("productsColumns.id")}
                        <ArrowUpDown className="ml-2 h-4 w-4" />
                    </Button>
                )
            },
            cell: ({ row }) => <div className="w-[80px]">{row.getValue("id")}</div>,
            enableSorting: true,
            enableHiding: false,
        },
        {
            accessorKey: "image",
            header: () => t("productsColumns.image"),
            cell: ({ row }) => {
                const image = row.getValue("image") as string;
                if (image) {

                    if (image.trim().length === 0) {
                        return <div className="flex items-center justify-center">
                            <div className="h-12 w-12 rounded-full bg-gray-200 text-[.7em] text-gray-500 text-center flex items-center justify-center">
                                {t("productsColumns.noImage")}
                            </div>
                        </div>
                    }
                    return (
                        <div className="flex items-center justify-center">
                            <Image src={image} alt={t("productsColumns.productImage")} className="h-12 w-12 rounded-full" width={400} height={400} />
                        </div>
                    )
                }
                else {
                    return <div className="flex items-center justify-center">
                        <div className="h-12 w-12 rounded-full bg-gray-200 text-[.7em] text-gray-500 text-center flex items-center justify-center">
                            {t("productsColumns.noImage")}
                        </div>
                    </div>
                }
            },
            enableSorting: false,
        },
        {
            accessorKey: "name",
            header: ({ column }) => {
                return (
                    <Button
                        variant="ghost"
                        onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
                    >
                        {t("productsColumns.name")}
                        <ArrowUpDown className="ml-2 h-4 w-4" />
                    </Button>
                )
            },
            cell: ({ row }) => <div className="font-medium">{row.getValue("name")}</div>,
            enableSorting: true,
        },
        {
            accessorKey: "brand",
            header: ({ column }) => {
                return (
                    <Button
                        variant="ghost"
                        onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
                    >
                        {t("productsColumns.brand")}
                        <ArrowUpDown className="ml-2 h-4 w-4" />
                    </Button>
                )
            },
            cell: ({ row }) => <div>{row.getValue("brand")}</div>,
            enableSorting: true,
        },
        {
            accessorKey: "description",
            header: () => t("productsColumns.description"),
            cell: ({ row }) => (
                <div className="max-w-[200px] truncate">
                    {row.getValue("description")}
                </div>
            ),
            enableSorting: false,
        },
        {
            accessorKey: "gender",
            header: ({ column }) => {
                return (
                    <Button
                        variant="ghost"
                        onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
                    >
                        {t("productsColumns.gender")}
                        <ArrowUpDown className="ml-2 h-4 w-4" />
                    </Button>
                )
            },
            cell: ({ row }) => (
                <div className="capitalize">
                    {(() => {
                        const g = String(row.getValue("gender") ?? "").toLowerCase()
                        return t.has(`services.${g}` as never) ? t(`services.${g}` as never) : String(row.getValue("gender") ?? "")
                    })()}
                </div>
            ),
            enableSorting: true,
        },
        {
            accessorKey: "price",
            header: ({ column }) => {
                return (
                    <Button
                        variant="ghost"
                        onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
                    >
                        {t("productsColumns.price")}
                        <ArrowUpDown className="ml-2 h-4 w-4" />
                    </Button>
                )
            },
            cell: ({ row }) => <div>{row.getValue("price")}</div>,
            enableSorting: true,
        },
        {
            accessorKey: "quantity",
            header: ({ column }) => {
                return (
                    <Button
                        variant="ghost"
                        onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
                    >
                        {t("productsColumns.quantity")}
                        <ArrowUpDown className="ml-2 h-4 w-4" />
                    </Button>
                )
            },
            cell: ({ row }) => <div>{row.getValue("quantity")}</div>,
            enableSorting: true,
        },
        {
            accessorKey: "is_active",
            header: ({ column }) => {
                return (
                    <Button
                        variant="ghost"
                        onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
                    >
                        {t("productsColumns.status")}
                        <ArrowUpDown className="ml-2 h-4 w-4" />
                    </Button>
                )
            },
            cell: ({ row }) => {
                const isActive = row.getValue("is_active") as boolean
                return (
                    <Badge variant={isActive ? "default" : "secondary"}>
                        {isActive ? t("productsColumns.active") : t("productsColumns.inactive")}
                    </Badge>
                )
            },
            enableSorting: true,
        },
        {
            accessorKey: "created_at",
            header: ({ column }) => {
                return (
                    <Button
                        variant="ghost"
                        onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
                    >
                        {t("productsColumns.createdAt")}
                        <ArrowUpDown className="ml-2 h-4 w-4" />
                    </Button>
                )
            },
            cell: ({ row }) => {
                return <LocalDate value={row.getValue("created_at")} />
            },
            enableSorting: true,
        },
        {
            id: "actions",
            enableHiding: false,
            cell: ({ row }) => {
                const product = row.original
                return (
                    <ProductActionsMenu
                        product={product}
                        onProductDeleted={onProductDeleted}
                        setOpenEdit={setOpenEdit}
                        setEditProduct={setEditProduct}
                    />
                )
            },
        },
    ]


    return columns;
}

