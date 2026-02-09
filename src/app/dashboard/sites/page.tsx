import { auth } from "@/auth"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { prisma } from "@/lib/prisma"
import { Plus } from "lucide-react"
import { SiteDialog } from "./site-dialog"
import { DeleteSiteButton } from "./delete-site-button"

export default async function SitesPage() {
    const session = await auth()
    const isAdmin = session?.user.role === "ADMIN"

    const sites = await prisma.site.findMany({
        where: isAdmin ? {} : { supervisorId: session?.user.id },
        include: {
            supervisor: { select: { name: true, email: true } },
            _count: { select: { labourers: true } }
        },
        orderBy: { createdAt: "desc" },
    })

    // We need to fetch potential supervisors for the dialog dropdown if Admin
    const potentialSupervisors = isAdmin ? await prisma.user.findMany({
        where: { role: "SUPERVISOR" },
        select: { id: true, name: true, email: true }
    }) : []

    return (
        <div className="flex flex-col gap-4">
            <div className="flex items-center justify-between">
                <h2 className="text-3xl font-bold tracking-tight">Sites</h2>
                {isAdmin && (
                    <SiteDialog supervisors={potentialSupervisors}>
                        <Button>
                            <Plus className="mr-2 h-4 w-4" /> Add Site
                        </Button>
                    </SiteDialog>
                )}
            </div>

            <Card>
                <CardHeader>
                    <CardTitle>All Sites</CardTitle>
                </CardHeader>
                <CardContent>
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Name</TableHead>
                                <TableHead>Address</TableHead>
                                <TableHead>Supervisor</TableHead>
                                <TableHead>Labourers</TableHead>
                                <TableHead className="w-[100px]">Actions</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {sites.map((site) => (
                                <TableRow key={site.id}>
                                    <TableCell className="font-medium">{site.name}</TableCell>
                                    <TableCell>{site.address || "-"}</TableCell>
                                    <TableCell>
                                        {site.supervisor?.name || site.supervisor?.email || "Unassigned"}
                                    </TableCell>
                                    <TableCell>{site._count.labourers}</TableCell>
                                    <TableCell>
                                        <div className="flex gap-2">
                                            {isAdmin && (
                                                <>
                                                    <SiteDialog site={site} supervisors={potentialSupervisors}>
                                                        <Button variant="ghost" size="sm">Edit</Button>
                                                    </SiteDialog>
                                                    <DeleteSiteButton id={site.id} />
                                                </>
                                            )}
                                        </div>
                                    </TableCell>
                                </TableRow>
                            ))}
                            {sites.length === 0 && (
                                <TableRow>
                                    <TableCell colSpan={5} className="text-center text-muted-foreground h-24">
                                        No sites found.
                                    </TableCell>
                                </TableRow>
                            )}
                        </TableBody>
                    </Table>
                </CardContent>
            </Card>
        </div>
    )
}
