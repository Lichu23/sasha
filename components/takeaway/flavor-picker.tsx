"use client";

import { useState } from "react";
import { Checkbox } from "@base-ui/react/checkbox";
import { Radio } from "@base-ui/react/radio";
import { RadioGroup } from "@base-ui/react/radio-group";
import { Drawer } from "@/components/ui/drawer";
import { QuantityField } from "@/components/ui/quantity-field";
import { CheckIcon, CloseIcon } from "@/components/icons";
import { flavorGroups, formatPrice, variantsOf, type Product } from "@/lib/menu";

export type FlavorChoice = { productId: number; sizeId: string; flavors: string[]; quantity: number };

const offeredBy = (product: Product) => new Set(flavorGroups(product)?.flatMap((g) => g.flavors));

/**
 * Version (sin TACC), size and flavours of one ice cream, inside a <TallSheet>. The size can be changed here at any
 * time: the flavours stay, and with more than the new size takes the customer removes the extra ones. The version
 * applies to the whole tub, so changing it drops the flavours its list doesn't have.
 */
export function FlavorPicker({
  product: opened,
  initial,
  action,
  onSubmit,
}: {
  product: Product;
  initial: FlavorChoice;
  /** The button's verb: "Agregar" or "Guardar". */
  action: string;
  onSubmit: (choice: FlavorChoice) => void;
}) {
  const [sizeId, setSizeId] = useState(initial.sizeId);
  const [flavors, setFlavors] = useState(initial.flavors);
  const [quantity, setQuantity] = useState(initial.quantity);
  const [productId, setProductId] = useState(initial.productId);

  const variants = variantsOf(opened);
  const product = variants.find((v) => v.id === productId) ?? opened;

  const switchVariant = (id: number) => {
    const offered = offeredBy(variants.find((v) => v.id === id)!);
    setProductId(id);
    setFlavors(flavors.filter((f) => offered.has(f)));
  };

  const size = product.sizes.find((s) => s.id === sizeId)!;
  const max = size.maxFlavors ?? 1;
  const extra = flavors.length - max;
  const full = flavors.length >= max;
  const chosen = new Set(flavors);

  const toggle = (flavor: string, checked: boolean) =>
    setFlavors((prev) => (checked ? [...prev, flavor] : prev.filter((f) => f !== flavor)));

  return (
    <>
      <div className="shrink-0 border-b border-line px-5 pt-2 pb-3">
        <div className="flex items-center justify-between gap-3">
          <Drawer.Title className="font-display text-2xl leading-tight font-semibold">{variants[0].name}</Drawer.Title>
          <Drawer.Close aria-label="Cerrar" className="grid size-11 shrink-0 place-items-center rounded-full bg-paper ring-1 ring-line">
            <CloseIcon />
          </Drawer.Close>
        </div>

        {/* Outside Drawer.Content a press starts the sheet's swipe, which swallows the click: opt the controls out. */}
        <RadioGroup
          data-base-ui-swipe-ignore
          aria-label="Tamaño"
          value={sizeId}
          onValueChange={(value: string) => setSizeId(value)}
          className="mt-3 grid grid-cols-4 gap-2"
        >
          {product.sizes.map((s) => (
            <Radio.Root
              key={s.id}
              value={s.id}
              data-size={s.id}
              className="flex min-h-14 cursor-pointer flex-col items-center justify-center rounded-2xl bg-paper px-1 text-center ring-1 ring-line outline-none select-none [touch-action:manipulation] focus-visible:ring-2 focus-visible:ring-brand data-checked:bg-brand data-checked:text-white data-checked:ring-brand"
            >
              <span className="text-sm leading-tight font-semibold">{s.label.replace(" promo", "")}</span>
              <span className="text-xs leading-tight tabular-nums opacity-75">{formatPrice(s.price)}</span>
            </Radio.Root>
          ))}
        </RadioGroup>

        {variants.length > 1 ? (
          <RadioGroup
            data-base-ui-swipe-ignore
            aria-label="Tipo de helado"
            value={String(productId)}
            onValueChange={(value: string) => switchVariant(Number(value))}
            className="mt-2 grid grid-cols-2 gap-1 rounded-full bg-paper p-1 ring-1 ring-line"
          >
            {variants.map((v) => (
              <Radio.Root
                key={v.id}
                value={String(v.id)}
                data-variant={v.id}
                className="grid min-h-10 cursor-pointer place-items-center rounded-full text-sm font-semibold text-muted outline-none select-none [touch-action:manipulation] focus-visible:ring-2 focus-visible:ring-brand data-checked:bg-ink data-checked:text-cream"
              >
                {v.variantLabel}
              </Radio.Root>
            ))}
          </RadioGroup>
        ) : null}

        <p className="mt-3 flex items-center justify-between gap-3 text-sm" aria-live="polite">
          <span className="font-semibold">
            Elegí hasta {max} gustos
            {size.label.includes("promo") ? <span className="ml-1.5 rounded-full bg-blush px-2 py-0.5 text-xs text-brand-ink">Promo</span> : null}
          </span>
          <span
            className={`rounded-full px-2.5 py-1 text-xs font-semibold tabular-nums ${
              extra > 0 ? "bg-red-700 text-white" : "bg-blush text-brand-ink"
            }`}
          >
            {flavors.length} de {max}
          </span>
        </p>
      </div>

      {/* Keyed so the other list starts from its top. */}
      <Drawer.Content key={product.id} className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-4">
        {flavorGroups(product)?.map((group) => (
          <fieldset key={group.name}>
            <legend className="sticky top-0 z-10 w-full bg-cream pt-4 pb-2 text-xs font-semibold tracking-wide text-muted uppercase">
              {group.name}
            </legend>
            <ul className="space-y-2">
              {group.flavors.map((flavor) => {
                const checked = chosen.has(flavor);
                return (
                  <li key={flavor}>
                    <label className="flex min-h-12 cursor-pointer items-center justify-between gap-3 rounded-2xl bg-paper px-4 py-2 ring-1 ring-line select-none [touch-action:manipulation] has-data-checked:bg-blush has-data-checked:ring-brand has-data-disabled:cursor-default has-data-disabled:opacity-45">
                      <span className="font-medium">{flavor}</span>
                      <Checkbox.Root
                        checked={checked}
                        disabled={!checked && full}
                        onCheckedChange={(next) => toggle(flavor, next)}
                        data-flavor={flavor}
                        className="grid size-6 shrink-0 place-items-center rounded-lg ring-1 ring-ink/30 outline-none focus-visible:ring-2 focus-visible:ring-brand data-checked:bg-brand data-checked:text-white data-checked:ring-brand"
                      >
                        <Checkbox.Indicator>
                          <CheckIcon width={16} height={16} />
                        </Checkbox.Indicator>
                      </Checkbox.Root>
                    </label>
                  </li>
                );
              })}
            </ul>
          </fieldset>
        ))}
      </Drawer.Content>

      <div data-base-ui-swipe-ignore className="shrink-0 border-t border-line bg-paper px-5 py-3">
        {flavors.length ? <p className="mb-2 truncate text-sm text-muted">{flavors.join(", ")}</p> : null}
        <div className="flex items-center gap-3">
          <QuantityField
            value={quantity}
            onChange={setQuantity}
            label="Cantidad"
            decrementLabel="Restar uno"
            incrementLabel="Sumar uno"
          />
          <button
            type="button"
            disabled={flavors.length === 0 || extra > 0}
            onClick={() => onSubmit({ productId, sizeId, flavors, quantity })}
            className="min-h-12 flex-1 rounded-full bg-brand px-4 font-semibold text-white tabular-nums transition-[background-color,transform] [touch-action:manipulation] hover:bg-brand-ink active:scale-[0.98] disabled:opacity-50"
          >
            {extra > 0
              ? `Quitá ${extra} ${extra === 1 ? "gusto" : "gustos"}`
              : flavors.length === 0
                ? "Elegí tus gustos"
                : `${action} · ${formatPrice(size.price * quantity)}`}
          </button>
        </div>
      </div>
    </>
  );
}
