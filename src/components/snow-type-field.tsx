"use client";

import { useState } from "react";
import { SNOW_TYPE_HELP, SNOW_TYPE_LABELS } from "@/lib/catalogue/labels";
import { SNOW_TYPES, type SnowType } from "@/lib/catalogue/vocab";

/**
 * The Snow type pull-down with a line under it saying what the chosen type
 * looks like (SNOW_TYPE_HELP), so everyone picks the same type for the same
 * snow (the owner's request). A native <select> cannot show a line per
 * choice on the iPad, so the line follows the choice instead. Uncontrolled:
 * the form reads `snow_type` as before.
 */
export function SnowTypeField({
  defaultValue,
  allowBlank = false,
  labelClass,
  fieldClass,
}: {
  defaultValue: SnowType | "";
  /** Edit this record can leave it unset; Today's check always has one. */
  allowBlank?: boolean;
  labelClass: string;
  fieldClass: string;
}) {
  const [picked, setPicked] = useState<string>(defaultValue);
  const help = picked ? SNOW_TYPE_HELP[picked as SnowType] : null;
  return (
    <label className={labelClass}>
      Snow type
      <select name="snow_type" defaultValue={defaultValue} onChange={(e) => setPicked(e.target.value)} className={fieldClass}>
        {allowBlank && <option value="">Not set</option>}
        {SNOW_TYPES.map((t) => (
          <option key={t} value={t}>
            {SNOW_TYPE_LABELS[t]}
          </option>
        ))}
      </select>
      {help && <span className="font-normal text-muted">{help}</span>}
    </label>
  );
}
