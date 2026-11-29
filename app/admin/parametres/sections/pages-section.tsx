import { prisma } from "@/lib/prisma";
import { ensureSitePagesSeeded } from "@/lib/settings";
import { updateSitePage } from "../actions";
import { TiptapEditor } from "@/components/editor/tiptap-editor";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { FileText, ExternalLink } from "lucide-react";
import Link from "next/link";

export async function PagesSection() {
  await ensureSitePagesSeeded();
  const pages = await prisma.sitePage.findMany({ orderBy: { title: "asc" } });

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-lg font-semibold flex items-center gap-2">
          <FileText className="h-5 w-5 text-primary" />
          Pages statiques du site
        </h2>
        <p className="text-sm text-muted-foreground mt-1">
          Contenu des pages institutionnelles (faculté, à propos, mentions
          légales, confidentialité). Utilisez l&apos;éditeur pour formater le
          texte en toute simplicité.
        </p>
      </div>

      {pages.map((p) => (
        <Card key={p.id}>
          <CardHeader>
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="min-w-0">
                <CardTitle className="text-base">{p.title}</CardTitle>
                <CardDescription>
                  Clé : <code className="text-xs">{p.key}</code>
                </CardDescription>
              </div>
              <Button asChild size="sm" variant="outline">
                <Link href={`/pages/${p.key}`} target="_blank">
                  <ExternalLink className="h-3.5 w-3.5 mr-1" />
                  Voir
                </Link>
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <form action={updateSitePage} className="space-y-3">
              <input type="hidden" name="id" value={p.id} />

              <div className="space-y-1">
                <Label htmlFor={`title-${p.id}`}>Titre</Label>
                <Input
                  id={`title-${p.id}`}
                  name="title"
                  defaultValue={p.title}
                  required
                />
              </div>

              <div className="space-y-1">
                <Label>Contenu</Label>
                <TiptapEditor
                  name="content"
                  defaultValue={p.content}
                />
              </div>

              <Button type="submit" size="sm">
                Enregistrer
              </Button>
            </form>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}