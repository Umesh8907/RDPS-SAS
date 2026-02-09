import { auth } from "@/auth"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { prisma } from "@/lib/prisma"
import { Plus } from "lucide-react"
import { ExpenseDialog } from "./expense-dialog"
import { DeleteExpenseButton } from "./delete-expense-button"
import { format } from "date-fns"

export default async function ExpensesPage() {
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

    const expenses = await prisma.expense.findMany({
        where: whereClause,
        include: {
            site: { select: { name: true } },
            paidBy: { select: { name: true } }
        },
        orderBy: { date: "desc" },
        take: 50 // Limit to recent 50
    })

    const sites = role === "ADMIN" ? await prisma.site.findMany({
        select: { id: true, name: true }
    }) : []

    return (
        <div className="flex flex-col gap-4">
            <div className="flex items-center justify-between">
                <h2 className="text-3xl font-bold tracking-tight">Expenses</h2>
                <ExpenseDialog sites={sites}>
                    <Button>
                        <Plus className="mr-2 h-4 w-4" /> Add Expense
                    </Button>
                </ExpenseDialog>
            </div>

            <Card>
                <CardHeader>
                    <CardTitle>Recent Expenses</CardTitle>
                </CardHeader>
                <CardContent>
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Date</TableHead>
                                <TableHead>Item</TableHead>
                                <TableHead>Description</TableHead>
                                <TableHead>Amount</TableHead>
                                <TableHead>Site</TableHead>
                                <TableHead>Paid By</TableHead>
                                <TableHead className="w-[100px]">Actions</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {expenses.map((expense) => (
                                <TableRow key={expense.id}>
                                    <TableCell>{format(new Date(expense.date), "PPP")}</TableCell>
                                    <TableCell className="font-medium">{expense.itemName}</TableCell>
                                    <TableCell>{expense.description}</TableCell>
                                    <TableCell>₹{expense.amount}</TableCell>
                                    <TableCell>{expense.site?.name}</TableCell>
                                    <TableCell>{expense.paidBy.name}</TableCell>
                                    <TableCell>
                                        <div className="flex gap-2">
                                            <DeleteExpenseButton id={expense.id} />
                                        </div>
                                    </TableCell>
                                </TableRow>
                            ))}
                            {expenses.length === 0 && (
                                <TableRow>
                                    <TableCell colSpan={7} className="text-center h-24 text-muted-foreground">
                                        No expenses recorded.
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
