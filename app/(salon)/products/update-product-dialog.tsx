"use client"

import { useTranslations } from "next-intl";
import { useTranslatedTexts } from "@/lib/i18n/use-translated-texts";
import { useApiMessage } from "@/lib/i18n/use-api-message";
import { Dispatch, SetStateAction, useEffect, useState } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import * as z from "zod"
import { Button } from "@/components/ui/button"
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog"
import {
    Form,
    FormControl,
    FormDescription,
    FormField,
    FormItem,
    FormLabel,
    FormMessage,
} from "@/components/ui/form"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select"
import { get_product_categories, ProductCategory } from "@/lib/api/category/category_api";
import { Switch } from "@/components/ui/switch"
import { toast } from "sonner"
import { Product } from "./columns"
import { update_product } from "@/lib/api/products/update_product"
import { upload_product_image } from "@/lib/api/products/upload_image"

const productFormSchema = z.object({
    name: z.string().min(1, "productNameIsRequired"),
    brand: z.string().min(1, "brandIsRequired"),
    description: z.string().min(1, "descriptionIsRequired"),
    gender: z.enum(["male", "female", "unisex"]),
    quantity: z.string().min(1, "quantityIsRequired"),
    is_active: z.boolean(),
    category: z.string().min(1, "categoryIsRequired"),
    sub_category: z.string(),
    price: z.number().min(1, "priceIsRequired"),
    image: z.string().min(1, "imageIsRequired")
})

type ProductFormValues = z.infer<typeof productFormSchema>

interface UpdateProductDialogProps {
    product: Product | null
    onProductUpdated: () => void
    open: boolean,
    setOpen: Dispatch<SetStateAction<boolean>>
}

export function UpdateProductDialog({ open, setOpen, onProductUpdated, product }: UpdateProductDialogProps) {
  const t = useTranslations();
  const apiMessage = useApiMessage();
    const [loading, setLoading] = useState(false)
    const [categories, setCategories] = useState<ProductCategory[]>();
    // Platform catalogue names: translated for display, the form still saves ids.
    const tr = useTranslatedTexts((categories ?? []).flatMap((c) => [c.name, ...c.sub_categories.map((s) => s.name)]));
    const [selectedCategory, setSelectedCategory] = useState<ProductCategory>();
    const [imageFile, setImageFile] = useState<File | null>(null);
    const [imagePreview, setImagePreview] = useState<string | null>(product?.image || null);
    const [imageUploading, setImageUploading] = useState(false);
    const [imageUploadProgress, setImageUploadProgress] = useState<number>(0);
    const [imageUrl, setImageUrl] = useState<string>(product?.image || "");

    console.log(imageFile);
    const form = useForm<ProductFormValues>({
        resolver: zodResolver(productFormSchema),
        defaultValues: product ? {
            name: product.name,
            brand: product.brand,
            description: product.description,
            gender: product.gender as "male" | "female" | "unisex",
            quantity: product.quantity,
            is_active: product.is_active,
            category: product.category.toString(),
            sub_category: product.sub_category?.toString(),
            price: product.price,
            image: product.image ?? ""
        } : {
            name: "",
            brand: "",
            description: "",
            gender: "unisex",
            quantity: "",
            is_active: true,
            category: "",
            sub_category: "",
            price: 0,
        },
    })

    const get_categories = async () => {
        const data = await get_product_categories();
        if (data.success) {
            if (data.data) {
                setCategories(data.data);
            }
        }
    }

    const onImageChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            const validTypes = ["image/jpeg", "image/png", "image/jpg"];
            if (!validTypes.includes(file.type)) {
                toast.error(t("toasts.invalidFileTypeOnlyJpgPng"));
                setImageFile(null);
                setImagePreview(null);
                setImageUrl("");
                setImageUploadProgress(0);
                return;
            }
            setImageFile(file);
            setImagePreview(URL.createObjectURL(file));
            setImageUploading(true);
            setImageUploadProgress(0);
            setImageUrl("");
            const uploadRes = await upload_product_image(file, product?.id || 0, (percent) => {
                setImageUploadProgress(percent);
            });
            setImageUploading(false);
            if (
                uploadRes &&
                typeof uploadRes === 'object' &&
                'success' in uploadRes &&
                'data' in uploadRes &&
                (uploadRes as any).success &&
                (uploadRes as any).data
            ) {
                //escape the space and special characters
                const imageUrl = encodeURI((uploadRes as any).data);
                setImageUrl(imageUrl);
                form.setValue('image', (uploadRes as any).data);
                toast.success(t("toasts.imageUploadedSuccessfully"));
            } else {
                setImageUrl("");
                setImageFile(null);
                setImagePreview(null);
                setImageUploadProgress(0);
                toast.error(apiMessage((uploadRes && typeof uploadRes === 'object' && 'message' in uploadRes && (uploadRes as any).message) || null, "apiMessages.imageUploadFailed"));
            }
        }
    };

    const onSubmit = async (data: ProductFormValues) => {
        if (product == null) {
            return
        }
        try {
            setLoading(true)
            if (!imageUrl) {
                toast.error(t("toasts.pleaseUploadAProductImageBefore"));
                setLoading(false);
                return;
            }
            const response = await update_product(product.id, {
                name: data.name,
                brand: data.brand,
                category: Number.parseInt(data.category),
                sub_category: Number.parseInt(data.sub_category),
                description: data.description,
                image: imageUrl,
                quantity: data.quantity,
                gender: data.gender,
                price: data.price
            })

            if (response.success) {
                onProductUpdated();
            }

            toast.success(t("toasts.productUpdatedSuccessfully"))
            form.reset()
            setImageFile(null);
            setImagePreview(null);
            setImageUrl("");
            setImageUploadProgress(0);
            setOpen(false)
            onProductUpdated()
        } catch (error) {
            console.error("Error updating product:", error)
            toast.error(t("toasts.failedToUpdateProductPleaseTry"))
        } finally {
            setLoading(false)
        }
    }

    useEffect(() => {
        get_categories();
    }, [])

    useEffect(() => {
        if (product?.category) {
            const category = categories?.find((category) => product.category == category.id);
            setSelectedCategory(category)
        }
    }, [categories])

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogContent className="sm:max-w-[600px]">
                <DialogHeader>
                    <DialogTitle>{t("updateProductDialog.updateProduct")}</DialogTitle>
                    <DialogDescription>
                        {t("updateProductDialog.fillInTheDetailsBelowTo")}
                    </DialogDescription>
                </DialogHeader>
                <Form {...form}>
                    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                        <div className="grid grid-cols-2 gap-4">
                            <FormField
                                control={form.control}
                                name="name"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>{t("updateProductDialog.productName")}</FormLabel>
                                        <FormControl>
                                            <Input placeholder={t("updateProductDialog.enterProductName")} {...field} />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                            <FormField
                                control={form.control}
                                name="brand"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>{t("updateProductDialog.brand")}</FormLabel>
                                        <FormControl>
                                            <Input placeholder={t("updateProductDialog.enterBrandName")} {...field} />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                        </div>

                        <FormField
                            control={form.control}
                            name="description"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>{t("updateProductDialog.description")}</FormLabel>
                                    <FormControl>
                                        <Textarea
                                            placeholder={t("updateProductDialog.enterProductDescription")}
                                            className="resize-none"
                                            {...field}
                                        />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />

                        {/* Image upload input */}
                        <div className="flex flex-col gap-2">
                            <label className="font-medium">{t("updateProductDialog.productImage")}</label>
                            <input
                                type="file"
                                accept="image/jpeg,image/png,image/jpg"
                                onChange={onImageChange}
                                disabled={loading || imageUploading}
                            />
                            {imagePreview && (
                                <img src={imagePreview} alt={t("updateProductDialog.preview")} className="w-32 h-32 object-cover rounded border mt-2" />
                            )}
                            {imageUploading && (
                                <div className="w-32 mt-2">
                                    <div className="h-2 bg-gray-200 rounded">
                                        <div
                                            className="h-2 bg-blue-500 rounded"
                                            style={{ width: `${imageUploadProgress}%` }}
                                        ></div>
                                    </div>
                                    <span className="text-xs">{t("updateProductDialog.uploading")} {imageUploadProgress}%</span>
                                </div>
                            )}
                            {imageUrl && !imageUploading && (
                                <span className="text-xs text-green-600">{t("updateProductDialog.imageUploaded")}</span>
                            )}
                            <div className="error text-red-500">
                                {form.getFieldState('image')?.error?.message}
                            </div>
                        </div>

                        <div className="grid grid-cols-3 gap-4">
                            <FormField
                                control={form.control}
                                name="gender"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>{t("updateProductDialog.gender")}</FormLabel>
                                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                                            <FormControl>
                                                <SelectTrigger>
                                                    <SelectValue placeholder={t("updateProductDialog.selectGender")} />
                                                </SelectTrigger>
                                            </FormControl>
                                            <SelectContent>
                                                <SelectItem value="male">{t("updateProductDialog.male")}</SelectItem>
                                                <SelectItem value="female">{t("updateProductDialog.female")}</SelectItem>
                                                <SelectItem value="unisex">{t("updateProductDialog.unisex")}</SelectItem>
                                            </SelectContent>
                                        </Select>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                            <FormField
                                control={form.control}
                                name="quantity"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>{t("updateProductDialog.quantity")}</FormLabel>
                                        <FormControl>
                                            <Input placeholder={t("updateProductDialog.eG30ml")} {...field} />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                            <FormField
                                control={form.control}
                                name="category"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>{t("updateProductDialog.category")}</FormLabel>
                                        <Select onValueChange={(value: string) => {
                                            if (categories) {
                                                const category_id = Number.parseInt(value);
                                                const selected_category = categories.find((category) => category.id == category_id);
                                                if (selected_category) {
                                                    setSelectedCategory(selected_category);
                                                    field.onChange(value);
                                                }
                                            }
                                        }} defaultValue={field.value}>
                                            <FormControl>
                                                <SelectTrigger>
                                                    <SelectValue placeholder={t("updateProductDialog.selectCategory")} />
                                                </SelectTrigger>
                                            </FormControl>
                                            <SelectContent>
                                                {categories?.map((category) => {
                                                    return <SelectItem value={category.id.toString()} key={category.id}>{tr(category.name)}</SelectItem>
                                                })}
                                            </SelectContent>
                                        </Select>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                        </div>

                        <FormField
                            control={form.control}
                            name="sub_category"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>{t("updateProductDialog.subCategory")}</FormLabel>
                                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                                        <FormControl>
                                            <SelectTrigger>
                                                <SelectValue placeholder={t("updateProductDialog.selectSubCategory")} />
                                            </SelectTrigger>
                                        </FormControl>
                                        <SelectContent>
                                            {selectedCategory?.sub_categories.map((category) => {
                                                return <SelectItem value={category.id.toString()} key={category.id}>{tr(category.name)}</SelectItem>
                                            })}
                                        </SelectContent>
                                    </Select>
                                    <FormMessage />
                                </FormItem>

                            )}
                        />

                        <FormField
                            control={form.control}
                            name="price"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>{t("updateProductDialog.price")}</FormLabel>
                                    <FormControl>
                                        <Input placeholder={t("updateProductDialog.enterPrice")} {...field} type="number" onChange={(e) => field.onChange(Number.parseInt(e.target.value.replace(/[^0-9.]/g, '')))} />
                                    </FormControl>
                                </FormItem>

                            )}
                        />
                        <FormField
                            control={form.control}
                            name="is_active"
                            render={({ field }) => (
                                <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                                    <div className="space-y-0.5">
                                        <FormLabel className="text-base">{t("updateProductDialog.activeStatus")}</FormLabel>
                                        <FormDescription>
                                            {t("updateProductDialog.enableThisToMakeTheProduct")}
                                        </FormDescription>
                                    </div>
                                    <FormControl>
                                        <Switch
                                            checked={field.value}
                                            onCheckedChange={field.onChange}
                                        />
                                    </FormControl>
                                </FormItem>
                            )}
                        />

                        <DialogFooter>
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => setOpen(false)}
                                disabled={loading}
                            >
                                {t("updateProductDialog.cancel")}
                            </Button>
                            <Button type="submit" disabled={loading || imageUploading}>
                                {loading ? t("updateProductDialog.updating") : t("updateProductDialog.updateProduct")}
                            </Button>
                        </DialogFooter>
                    </form>
                </Form>
            </DialogContent>
        </Dialog>
    )
}