import { auth } from "@/auth"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { prisma } from "@/lib/prisma"
import { SalaryFilter } from "./salary-filter"
import { startOfMonth, endOfMonth } from "date-fns"
import { PrintButton } from "@/components/print-button"
import { PdfExportButton } from "@/components/pdf-export-button"

export default async function SalaryPage({
    searchParams,
}: {
    searchParams?: Promise<{
        siteId?: string,
        month?: string,
        year?: string
    }>
}) {
    const session = await auth()
    const role = session?.user.role
    const userId = session?.user.id

    const params = await searchParams

    // 1. Determine Site ID / Access
    let sites: { id: string, name: string }[] = []

    if (role === "SUPERVISOR") {
        const managedSite = await prisma.site.findFirst({
            where: { supervisorId: userId },
            select: { id: true, name: true }
        })
        if (managedSite) sites = [managedSite]
    } else if (role === "ADMIN") {
        sites = await prisma.site.findMany({ select: { id: true, name: true } })
    }

    // Current Selection
    const siteId = params?.siteId || (sites.length > 0 ? sites[0].id : "")

    // Date Range
    const now = new Date()
    const year = parseInt(params?.year || now.getFullYear().toString())
    const month = parseInt(params?.month || (now.getMonth() + 1).toString())

    const startDate = startOfMonth(new Date(year, month - 1))
    const endDate = endOfMonth(new Date(year, month - 1))

    // 2. Fetch Data (if site selected)
    let salaryData: any[] = []
    let siteName = ""

    if (siteId) {
        const site = sites.find(s => s.id === siteId)
        siteName = site ? site.name : ""

        // Fetch Labour on this site
        const labourers = await prisma.labour.findMany({
            where: { siteId },
            orderBy: { name: "asc" }
        })

        // Fetch Attendance in range
        const attendance = await prisma.attendance.findMany({
            where: {
                siteId,
                date: { gte: startDate, lte: endDate }
            }
        })

        // Fetch Advances in range
        const advances = await prisma.advancePayment.findMany({
            where: {
                siteId,
                date: { gte: startDate, lte: endDate }
            }
        })

        // Calculate
        salaryData = labourers.map((l: any) => {
            const myAttendance = attendance.filter((a: any) => a.labourId === l.id)
            const myAdvances = advances.filter((a: any) => a.labourId === l.id)

            const daysWorked = myAttendance.reduce((sum: number, a: any) => sum + (a.value || 0), 0)
            const totalWage = daysWorked * l.dailyWage
            const totalAdvances = myAdvances.reduce((sum: number, a: any) => sum + a.amount, 0)
            const netPayable = totalWage - totalAdvances

            return {
                id: l.id,
                name: l.name,
                wage: l.dailyWage,
                daysWorked,
                totalWage,
                totalAdvances,
                netPayable
            }
        })
    }

    // Prepare data for PDF
    const pdfColumns = ["Labour Name", "Daily Wage", "Days Worked", "Total Earnings", "Advances", "Net Payable"]
    const pdfData = salaryData.map(row => [
        row.name,
        row.wage,
        row.daysWorked.toFixed(1),
        row.totalWage.toFixed(0),
        row.totalAdvances,
        row.netPayable.toFixed(0)
    ])

    return (
        <div className="flex flex-col gap-4">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 print:hidden">
                <h2 className="text-3xl font-bold tracking-tight">Salary Sheet</h2>
                <div className="flex gap-2 flex-wrap">
                    <SalaryFilter sites={sites} />
                    <PrintButton />
                    {salaryData.length > 0 && (
                        <PdfExportButton
                            title={`Salary Sheet - ${siteName} - ${startDate.toLocaleString('default', { month: 'long', year: 'numeric' })}`}
                            fileName={`salary_sheet_${year}_${month}`}
                            columns={pdfColumns}
                            data={pdfData}
                        />
                    )}
                </div>
            </div>

            <Card>
                <CardHeader>
                    <CardTitle>
                        Report for {startDate.toLocaleString('default', { month: 'long', year: 'numeric' })}
                    </CardTitle>
                </CardHeader>
                <CardContent>
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Labour Name</TableHead>
                                <TableHead>Daily Wage</TableHead>
                                <TableHead>Days Worked</TableHead>
                                <TableHead>Total Earnings</TableHead>
                                <TableHead>Advances</TableHead>
                                <TableHead className="font-bold">Net Payable</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {salaryData.map((row) => (
                                <TableRow key={row.id}>
                                    <TableCell className="font-medium">{row.name}</TableCell>
                                    <TableCell>₹{row.wage}</TableCell>
                                    <TableCell>{row.daysWorked.toFixed(1)}</TableCell>
                                    <TableCell>₹{row.totalWage.toFixed(0)}</TableCell>
                                    <TableCell className="text-red-500">- ₹{row.totalAdvances}</TableCell>
                                    <TableCell className="font-bold">₹{row.netPayable.toFixed(0)}</TableCell>
                                </TableRow>
                            ))}
                            {salaryData.length === 0 && (
                                <TableRow>
                                    <TableCell colSpan={6} className="text-center h-24 text-muted-foreground">
                                        {siteId ? "No data for this period." : "Select a site."}
                                    </TableCell>
                                </TableRow>
                            )}
                        </TableBody>
                    </Table>
                </CardContent>
            </Card>

            {salaryData.length > 0 && (
                <div className="flex justify-end gap-4 p-4 bg-muted/20 rounded-lg">
                    <div className="text-right">
                        <div className="text-sm text-muted-foreground">Total Payable</div>
                        <div className="text-2xl font-bold">
                            ₹{salaryData.reduce((sum, r) => sum + r.netPayable, 0).toFixed(0)}
                        </div>
                    </div>
                </div>
            )}
        </div>
    )
}
