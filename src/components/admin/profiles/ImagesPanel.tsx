"use client";

import type { ImageRight } from "@prisma/client";
import { useId, useState } from "react";
import { canBeCover, MAX_COMMENTARY_IMAGES, MIN_COMMENTARY_NOTE } from "@/lib/profiles/image-rules";
import { ActionButton } from "./ActionButton";
import { FieldsForm, type FormField, inputClass, quietButtonClass } from "./FieldsForm";
import type { ImageItem, ProfileItem, Send } from "./types";

const RIGHT_NAMES: Record<ImageRight, string> = {
  PUBLIC_DOMAIN: "Public domain",
  OPEN_LICENCE: "Open licence",
  ARTIST_PROVIDED: "Given to us by the artist",
  PERMITTED: "Used with permission",
  COMMENTARY: "Shown small, with credit and source",
};

const DETAILS: FormField[] = [
  { name: "title", label: "Title", type: "text", required: true },
  { name: "year", label: "Year", type: "year" },
  { name: "credit", label: "Credit line", type: "text", required: true, hint: "Such as © Artist name, or the museum" },
  { name: "sourceUrl", label: "Where the image comes from", type: "url" },
  { name: "rightNote", label: "Permission or licence", type: "text", hint: "Who agreed and when, or the name of the licence" },
  {
    name: "note", label: "About this painting", type: "longText", counted: true,
    hint: `A painting shown for discussion needs at least ${MIN_COMMENTARY_NOTE} characters`,
  },
];
const NEW_IMAGE: FormField[] = [
  {
    name: "role", label: "This is a", type: "select", required: true,
    options: [{ value: "PAINTING", label: "Painting" }, { value: "PORTRAIT", label: "Portrait of the artist" }],
  },
  {
    name: "right", label: "Why we may show it", type: "select", required: true,
    options: Object.entries(RIGHT_NAMES).map(([value, label]) => ({ value, label })),
  },
  ...DETAILS,
];

function ImageRow({ image, send }: { image: ImageItem; send: Send }) {
  const [editing, setEditing] = useState(false);
  const path = `/images/${image.id}`;
  return (
    <li className="p-4 bg-card border border-border rounded-lg flex flex-wrap gap-4">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={image.url} alt={image.title} width={image.width} height={image.height} className="w-40 h-auto self-start" />
      <div className="flex-1 min-w-64 space-y-2">
        {editing ? (
          <FieldsForm fields={DETAILS} initial={image} submitLabel="Save details" onCancel={() => setEditing(false)}
            onSubmit={async (values) => {
              const error = await send("PATCH", path, values);
              if (!error) setEditing(false);
              return error;
            }} />
        ) : (
          <>
            <p className="font-medium text-foreground">{image.title}{image.year ? `, ${image.year}` : ""}</p>
            <p className="text-sm text-muted">{image.credit}. {RIGHT_NAMES[image.right]}{image.role === "PORTRAIT" ? ". Portrait" : ""}</p>
            {image.note ? <p className="text-sm text-foreground">{image.note}</p> : null}
            {image.cover ? <p className="text-sm font-medium text-foreground">Page header</p> : null}
            {image.hiddenAt ? <p className="text-sm text-foreground">Hidden from visitors: someone asked us to remove it. Answer the request on the Artist profiles page.</p> : null}
            <div className="flex flex-wrap gap-2">
              {canBeCover(image) ? (
                <ActionButton action={() => send("PATCH", path, { cover: !image.cover })}>{image.cover ? "Stop using as page header" : "Use as page header"}</ActionButton>
              ) : null}
              <button type="button" onClick={() => setEditing(true)} className={quietButtonClass}>Edit</button>
              <ActionButton confirm="Delete this image?" action={() => send("DELETE", path)}>Delete</ActionButton>
            </div>
          </>
        )}
      </div>
    </li>
  );
}

export function ImagesPanel({ profile, send }: { profile: ProfileItem; send: Send }) {
  const id = useId();
  const [file, setFile] = useState<File | null>(null);
  const [round, setRound] = useState(0); // a new key empties the file box
  const used = profile.images.filter((image) => image.right === "COMMENTARY" && image.role === "PAINTING").length;

  async function add(details: Record<string, unknown>) {
    if (!file) return "Choose an image";
    const body = new FormData();
    body.set("file", file);
    body.set("details", JSON.stringify(details));
    const error = await send("POST", "/images", body);
    if (!error) {
      setFile(null);
      setRound((old) => old + 1);
    }
    return error;
  }

  return (
    <div className="space-y-6">
      <section className="p-4 bg-card border border-border rounded-lg space-y-3">
        <h2 className="font-semibold text-foreground">New image</h2>
        <p className="text-sm text-muted">{used} of {MAX_COMMENTARY_IMAGES} commentary paintings used. One portrait may also be shown with credit and source.</p>
        <div>
          <label htmlFor={id} className="text-sm font-medium text-foreground">Image file</label>
          <input key={round} id={id} type="file" accept="image/jpeg,image/png,image/webp,image/gif,image/avif" className={inputClass}
            onChange={(event) => setFile(event.target.files?.[0] ?? null)} />
        </div>
        <FieldsForm fields={NEW_IMAGE} submitLabel="Add image" onSubmit={add} />
      </section>
      <ul className="space-y-2">
        {profile.images.map((image) => <ImageRow key={image.id} image={image} send={send} />)}
      </ul>
    </div>
  );
}
