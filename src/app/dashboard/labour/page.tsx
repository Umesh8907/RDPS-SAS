import { auth } from "@/auth"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { prisma } from "@/lib/prisma"
import { Plus } from "lucide-react"
import { LabourDialog } from "./labour-dialog"
import { DeleteLabourButton } from "./delete-labour-button"

export default async function LabourPage() {
    const session = await auth()
    const role = session?.user.role
    const userId = session?.user.id

    let whereClause = {}
    let managedSiteId = null

    if (role === "SUPERVISOR" && userId) {
        const managedSite = await prisma.site.findFirst({
            where: { supervisorId: userId },
            select: { id: true }
        })

        if (managedSite) {
            managedSiteId = managedSite.id
            whereClause = { siteId: managedSite.id }
        } else {
            // Supervisor with no site
            whereClause = { siteId: "none" }
        }
    }

    const labourers = await prisma.labour.findMany({
        where: whereClause,
        include: {
            site: { select: { name: true } }
        },
        orderBy: { name: "asc" },
    })

    // For Admin to select site in Dialog
    const sites = role === "ADMIN" ? await prisma.site.findMany({
        select: { id: true, name: true }
    }) : []

    return (
        <div className="flex flex-col gap-4">
            <div className="flex items-center justify-between">
                <h2 className="text-3xl font-bold tracking-tight">Labour</h2>
                <LabourDialog sites={sites}>
                    <Button disabled={role === "SUPERVISOR" && !managedSiteId}>
                        <Plus className="mr-2 h-4 w-4" /> Add Labour
                    </Button>
                </LabourDialog>
            </div>

            <Card>
                <CardHeader>
                    <CardTitle>Labour List</CardTitle>
                </CardHeader>
                <CardContent>
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Name</TableHead>
                                <TableHead>Type</TableHead>
                                <TableHead>Daily Wage</TableHead>
                                <TableHead>Site</TableHead>
                                <TableHead className="w-[100px]">Actions</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {labourers.map((labour) => (
                                <TableRow key={labour.id}>
                                    <TableCell className="font-medium">{labour.name}</TableCell>
                                    <TableCell>{labour.type}</TableCell>
                                    <TableCell>₹{labour.dailyWage}</TableCell>
                                    <TableCell>{labour.site?.name || "Unassigned"}</TableCell>
                                    <TableCell>
                                        <div className="flex gap-2">
                                            <LabourDialog labour={labour} sites={sites}>
                                                <Button variant="ghost" size="sm">Edit</Button>
                                            </LabourDialog>
                                            <DeleteLabourButton id={labour.id} />
                                        </div>
                                    </TableCell>
                                </TableRow>
                            ))}
                            {labourers.length === 0 && (
                                <TableRow>
                                    <TableCell colSpan={5} className="text-center text-muted-foreground h-24">
                                        No workers found.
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
