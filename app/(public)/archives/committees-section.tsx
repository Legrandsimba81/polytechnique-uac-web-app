import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Avatar } from "@/components/ui/avatar";
import { ArrowRight, Users } from "lucide-react";

export async function CommitteesSection() {
  const committees = await prisma.committee.findMany({
    where: { status: "ARCHIVED" },
    orderBy: { year: "desc" },
    include: {
      members: {
        where: { role: "DELEGUE" },
        take: 1,
      },
      _count: { select: { members: true, ministries: true } },
    },
  });

  if (committees.length === 0) {
    return (
      <div className="rounded-xl border p-12 text-center space-y-2">
        <Users className="h-8 w-8 mx-auto text-muted-foreground" />
        <p className="text-lg font-medium">Aucun comité archivé</p>
        <p className="text-sm text-muted-foreground">
          Les anciens comités apparaîtront ici.
        </p>
      </div>
    );
  }

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {committees.map((c) => {
        const delegate = c.members[0];
        return (
          <Card key={c.id} className="flex flex-col">
            <CardHeader>
              <CardTitle className="text-lg flex items-center justify-between">
                <span>{c.name}</span>
                <Badge variant="secondary">Archivé</Badge>
              </CardTitle>
              <p className="text-xs text-muted-foreground">Mandat {c.year}</p>
            </CardHeader>
            <CardContent className="flex-1 flex flex-col gap-3">
              {delegate && (
                <div className="flex items-center gap-3">
                  <Avatar
                    name={delegate.fullName}
                    src={delegate.photoUrl}
                    size={48}
                  />
                  <div className="min-w-0">
                    <p className="text-sm font-medium truncate">
                      {delegate.fullName}
                    </p>
                    <p className="text-xs text-muted-foreground">Délégué</p>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="rounded-md bg-muted/50 p-2">
                  <p className="text-muted-foreground">Membres</p>
                  <p className="font-bold text-sm">{c._count.members}</p>
                </div>
                <div className="rounded-md bg-muted/50 p-2">
                  <p className="text-muted-foreground">Ministères</p>
                  <p className="font-bold text-sm">{c._count.ministries}</p>
                </div>
              </div>

              <Button asChild size="sm" className="mt-auto w-full">
                <Link href={`/archives/comites/${c.id}`}>
                  Voir le comité
                  <ArrowRight className="h-3.5 w-3.5 ml-1" />
                </Link>
              </Button>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}