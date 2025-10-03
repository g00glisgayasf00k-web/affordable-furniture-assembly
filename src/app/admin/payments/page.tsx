import { auth } from "next-auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import Link from "next/link";

async function getPayments() {
	return prisma.payment.findMany({
		include: {
			job: {
				include: {
					customer: { select: { name: true, email: true } },
					category: true,
				},
			},
			payer: { select: { name: true, email: true } },
			payee: { select: { name: true, email: true } },
			quote: {
				include: {
					tradesperson: { select: { name: true, email: true } },
				},
			},
		},
		orderBy: { createdAt: "desc" },
	});
}

export default async function AdminPaymentsPage() {
	const session = await auth();
	if (!session?.user || (session.user as any).role !== "ADMIN") {
		redirect("/signin");
	}

	const payments = await getPayments();

	const totalAmount = payments.reduce((sum, payment) => sum + Number(payment.amount), 0);
	const completedPayments = payments.filter((p) => p.status === "COMPLETED");
	const pendingPayments = payments.filter((p) => p.status === "PENDING");

	return (
		<div className="max-w-7xl mx-auto py-10">
			<div className="flex justify-between items-center mb-8">
				<h1 className="text-3xl font-semibold">Payment Management</h1>
				<Link href="/admin" className="bg-gray-600 text-white px-4 py-2 rounded">
					Back to Dashboard
				</Link>
			</div>

			{/* Payment Stats */}
			<div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
				<div className="bg-white border rounded-lg p-6">
					<h3 className="text-lg font-semibold text-gray-700">Total Volume</h3>
					<p className="text-3xl font-bold text-green-600">£{totalAmount.toFixed(2)}</p>
				</div>
				<div className="bg-white border rounded-lg p-6">
					<h3 className="text-lg font-semibold text-gray-700">Completed</h3>
					<p className="text-3xl font-bold text-blue-600">{completedPayments.length}</p>
				</div>
				<div className="bg-white border rounded-lg p-6">
					<h3 className="text-lg font-semibold text-gray-700">Pending</h3>
					<p className="text-3xl font-bold text-orange-600">{pendingPayments.length}</p>
				</div>
			</div>

			{/* Payments Table */}
			<div className="bg-white border rounded-lg overflow-hidden">
				<table className="w-full">
					<thead className="bg-gray-50">
						<tr>
							<th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
								Job
							</th>
							<th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
								Amount
							</th>
							<th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
								Status
							</th>
							<th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
								Payer
							</th>
							<th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
								Payee
							</th>
							<th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
								Date
							</th>
						</tr>
					</thead>
					<tbody className="bg-white divide-y divide-gray-200">
						{payments.map((payment) => (
							<tr key={payment.id}>
								<td className="px-6 py-4 whitespace-nowrap">
									<div>
										<div className="text-sm font-medium text-gray-900">
											{payment.job.title}
										</div>
										<div className="text-sm text-gray-500">
											{payment.job.category.name}
										</div>
									</div>
								</td>
								<td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
									£{payment.amount.toString()}
								</td>
								<td className="px-6 py-4 whitespace-nowrap">
									<span
										className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
											payment.status === "COMPLETED"
												? "bg-green-100 text-green-800"
												: payment.status === "PENDING"
												? "bg-yellow-100 text-yellow-800"
												: payment.status === "FAILED"
												? "bg-red-100 text-red-800"
												: "bg-gray-100 text-gray-800"
										}`}
									>
										{payment.status}
									</span>
								</td>
								<td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
									{payment.payer.name || payment.payer.email}
								</td>
								<td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
									{payment.payee.name || payment.payee.email}
								</td>
								<td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
									{new Date(payment.createdAt).toLocaleDateString()}
								</td>
							</tr>
						))}
					</tbody>
				</table>
			</div>

			{payments.length === 0 && (
				<div className="text-center py-8">
					<p className="text-gray-500">No payments found.</p>
				</div>
			)}
		</div>
	);
}
