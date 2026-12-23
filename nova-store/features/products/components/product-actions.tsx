"use client";
import { useState } from "react";
import { Heart, ShoppingCart } from "lucide-react";
import { getBrowserApiClient } from "@/lib/api/browser";
import type { ApiSchemas } from "@/lib/api/types";
export function ProductActions({product}:{product:ApiSchemas["Product"]}){
 const [cartLoading,setCartLoading]=useState(false);const [favoriteLoading,setFavoriteLoading]=useState(false);const [cartDone,setCartDone]=useState(false);const [favoriteDone,setFavoriteDone]=useState(false);const [error,setError]=useState("");
 async function addToCart(){setCartLoading(true);setError("");try{await getBrowserApiClient().post<ApiSchemas["CartResponse"],ApiSchemas["AddCartItemRequest"]>("/cart/items",{body:{productId:product.id,quantity:1}});setCartDone(true);window.dispatchEvent(new Event("nova:cart-updated"));}catch{setError("عملیات انجام نشد؛ وارد حساب شوید یا دوباره تلاش کنید.");}finally{setCartLoading(false);}}
 async function addFavorite(){setFavoriteLoading(true);setError("");try{await getBrowserApiClient().post<ApiSchemas["FavoriteResponse"],ApiSchemas["AddFavoriteRequest"]>("/favorites",{body:{productId:product.id}});setFavoriteDone(true);window.dispatchEvent(new Event("nova:favorites-updated"));}catch{setError("عملیات انجام نشد؛ وارد حساب شوید یا دوباره تلاش کنید.");}finally{setFavoriteLoading(false);}}
 return <div className="mt-4 grid gap-2 sm:grid-cols-[1fr_auto]"><button disabled={!product.isActive||product.stock<1||cartLoading} onClick={()=>void addToCart()} className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground disabled:opacity-50"><ShoppingCart size={17}/>{cartDone?"به سبد اضافه شد":cartLoading?"در حال افزودن...":"افزودن به سبد خرید"}</button><button disabled={favoriteLoading} onClick={()=>void addFavorite()} aria-label="افزودن به علاقه‌مندی‌ها" className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-border px-4 text-sm"><Heart size={17}/>{favoriteDone?"ذخیره شد":favoriteLoading?"در حال ذخیره...":"علاقه‌مندی"}</button>{error&&<p role="alert" className="sm:col-span-2 text-xs text-rose-600">{error}</p>}</div>;
}
