import { auth } from "@/auth"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { prisma } from "@/lib/prisma"
import { SalaryFilter } from "../../salary/salary-filter"
import { startOfMonth, endOfMonth } from "date-fns"
import { PdfExportButton } from "@/components/pdf-export-button"
import { format } from "date-fns"

export default async function ExpenseReportPage({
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

    // 1. Determine Access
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

    const siteId = params?.siteId || (sites.length > 0 ? sites[0].id : "")

    // Date Range
    const now = new Date()
    const year = parseInt(params?.year || now.getFullYear().toString())
    const month = parseInt(params?.month || (now.getMonth() + 1).toString())

    const startDate = startOfMonth(new Date(year, month - 1))
    const endDate = endOfMonth(new Date(year, month - 1))

    // 2. Fetch Data
    let expenses: any[] = []
    let siteName = ""

    if (siteId) {
        const site = sites.find(s => s.id === siteId)
        siteName = site ? site.name : ""

        expenses = await prisma.expense.findMany({
            where: {
                siteId,
                date: { gte: startDate, lte: endDate }
            },
            include: {
                paidBy: { select: { name: true } }
            },
            orderBy: { date: "asc" }
        })
    }

    // PDF Prep
    const pdfColumns = ["Date", "Item", "Description", "Amount", "Paid By"]
    const pdfData = expenses.map(row => [
        format(new Date(row.date), "dd/MM/yyyy"),
        row.itemName,
        row.description || "",
        row.amount.toString(),
        row.paidBy.name
    ])

    const totalAmount = expenses.reduce((sum, e) => sum + e.amount, 0)

    // Append Total Row to PDF?
    pdfData.push(["", "", "TOTAL", totalAmount.toString(), ""])

    return (
        <div className="flex flex-col gap-4">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 print:hidden">
                <h2 className="text-3xl font-bold tracking-tight">Expense Report</h2>
                <div className="flex gap-2 flex-wrap">
                    <SalaryFilter sites={sites} />
                    {expenses.length > 0 && (
                        <PdfExportButton
                            title={`Expense Report - ${siteName} - ${startDate.toLocaleString('default', { month: 'long', year: 'numeric' })}`}
                            fileName={`expenses_${year}_${month}`}
                            columns={pdfColumns}
                            data={pdfData}
                        />
                    )}
                </div>
            </div>

            <Card>
                <CardHeader>
                    <CardTitle>
                        {startDate.toLocaleString('default', { month: 'long', year: 'numeric' })}
                    </CardTitle>
                </CardHeader>
                <CardContent>
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Date</TableHead>
                                <TableHead>Item</TableHead>
                                <TableHead>Description</TableHead>
                                <TableHead>Paid By</TableHead>
                                <TableHead className="text-right">Amount</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {expenses.map((expense) => (
                                <TableRow key={expense.id}>
                                    <TableCell>{format(new Date(expense.date), "PPP")}</TableCell>
                                    <TableCell className="font-medium">{expense.itemName}</TableCell>
                                    <TableCell>{expense.description}</TableCell>
                                    <TableCell>{expense.paidBy.name}</TableCell>
                                    <TableCell className="text-right">₹{expense.amount}</TableCell>
                                </TableRow>
                            ))}
                            {expenses.length > 0 && (
                                <TableRow className="bg-muted/50 font-bold">
                                    <TableCell colSpan={4} className="text-right">Total</TableCell>
                                    <TableCell className="text-right">₹{totalAmount}</TableCell>
                                </TableRow>
                            )}
                            {expenses.length === 0 && (
                                <TableRow>
                                    <TableCell colSpan={5} className="text-center h-24 text-muted-foreground">
                                        {siteId ? "No expenses found for this period." : "Select a site."}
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
