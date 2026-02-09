import { auth } from "@/auth"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { prisma } from "@/lib/prisma"
import { Plus } from "lucide-react"
import { MachineryDialog } from "./machinery-dialog"
import { DeleteMachineryButton } from "./delete-machinery-button"
import { format } from "date-fns"

export default async function MachineryPage() {
    const session = await auth()
    const role = session?.user.role
    const userId = session?.user.id

    let whereClause = {}

    if (role === "SUPERVISOR" && userId) {
        const managedSite = await prisma.site.findFirst({
            where: { supervisorId: userId },
            select: { id: true }
        })

        if (managedSite) {
            whereClause = { siteId: managedSite.id }
        } else {
            whereClause = { siteId: "none" }
        }
    }

    const logs = await prisma.machineryLog.findMany({
        where: whereClause,
        include: {
            site: { select: { name: true } }
        },
        orderBy: { date: "desc" },
        take: 50
    })

    const sites = role === "ADMIN" ? await prisma.site.findMany({
        select: { id: true, name: true }
    }) : []

    return (
        <div className="flex flex-col gap-4">
            <div className="flex items-center justify-between">
                <h2 className="text-3xl font-bold tracking-tight">Machinery</h2>
                <MachineryDialog sites={sites}>
                    <Button>
                        <Plus className="mr-2 h-4 w-4" /> Add Log
                    </Button>
                </MachineryDialog>
            </div>

            <Card>
                <CardHeader>
                    <CardTitle>Usage Logs</CardTitle>
                </CardHeader>
                <CardContent>
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Date</TableHead>
                                <TableHead>Machine</TableHead>
                                <TableHead>Readings (Start - End)</TableHead>
                                <TableHead>Total Hours</TableHead>
                                <TableHead>Rate/Hr</TableHead>
                                <TableHead>Total Amount</TableHead>
                                <TableHead>Site</TableHead>
                                <TableHead className="w-[100px]">Actions</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {logs.map((log) => (
                                <TableRow key={log.id}>
                                    <TableCell>{format(new Date(log.date), "PPP")}</TableCell>
                                    <TableCell className="font-medium">{log.machineName}</TableCell>
                                    <TableCell>{log.startReading} - {log.endReading}</TableCell>
                                    <TableCell>{log.totalHours}</TableCell>
                                    <TableCell>₹{log.ratePerHour}</TableCell>
                                    <TableCell>₹{log.totalAmount}</TableCell>
                                    <TableCell>{log.site?.name}</TableCell>
                                    <TableCell>
                                        <div className="flex gap-2">
                                            <DeleteMachineryButton id={log.id} />
                                        </div>
                                    </TableCell>
                                </TableRow>
                            ))}
                            {logs.length === 0 && (
                                <TableRow>
                                    <TableCell colSpan={8} className="text-center h-24 text-muted-foreground">
                                        No machinery logs found.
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
