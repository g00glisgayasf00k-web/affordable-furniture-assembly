import { auth } from "next-auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import Link from "next/link";

async function getJobs() {
	return prisma.jobRequest.findMany({
		include: {
			customer: { select: { name: true, email: true } },
			category: true,
			quotes: {
				include: {
					tradesperson: { select: { name: true, email: true } },
				},
			},
			payments: true,
		},
		orderBy: { createdAt: "desc" },
	});
}

export default async function AdminJobsPage() {
	const session = await auth();
	if (!session?.user || (session.user as any).role !== "ADMIN") {
		redirect("/signin");
	}

	const jobs = await getJobs();

	return (
		<div className="max-w-7xl mx-auto py-10">
			<div className="flex justify-between items-center mb-8">
				<h1 className="text-3xl font-semibold">Job Management</h1>
				<Link href="/admin" className="bg-gray-600 text-white px-4 py-2 rounded">
					Back to Dashboard
				</Link>
			</div>

			<div className="space-y-6">
				{jobs.map((job) => (
					<div key={job.id} className="bg-white border rounded-lg p-6">
						<div className="flex justify-between items-start mb-4">
							<div>
								<h3 className="text-xl font-semibold">{job.title}</h3>
								<p className="text-gray-600">
									by {job.customer.name || job.customer.email}
								</p>
								<p className="text-sm text-gray-500">
									{job.category.name} • {job.location}
								</p>
							</div>
							<div className="text-right">
								<p className="text-2xl font-bold">£{job.budget.toString()}</p>
								<p className="text-sm text-gray-500">
									{new Date(job.createdAt).toLocaleDateString()}
								</p>
							</div>
						</div>

						<p className="text-gray-700 mb-4">{job.description}</p>

						{/* Quotes */}
						{job.quotes.length > 0 && (
							<div className="mb-4">
								<h4 className="font-semibold mb-2">Quotes ({job.quotes.length})</h4>
								<div className="space-y-2">
									{job.quotes.map((quote) => (
										<div
											key={quote.id}
											className={`p-3 rounded ${
												quote.accepted
													? "bg-green-50 border border-green-200"
													: "bg-gray-50"
											}`}
										>
											<div className="flex justify-between items-center">
												<div>
													<p className="font-medium">
														{quote.tradesperson.name || quote.tradesperson.email}
													</p>
													<p className="text-lg font-semibold">
														£{quote.amount.toString()}
													</p>
													{quote.message && (
														<p className="text-sm text-gray-600">{quote.message}</p>
													)}
												</div>
												<div className="text-right">
													{quote.accepted && (
														<span className="bg-green-100 text-green-800 px-2 py-1 rounded text-sm">
															Accepted
														</span>
													)}
													<p className="text-sm text-gray-500">
														{new Date(quote.createdAt).toLocaleDateString()}
													</p>
												</div>
											</div>
										</div>
									))}
								</div>
							</div>
						)}

						{/* Payments */}
						{job.payments.length > 0 && (
							<div className="mb-4">
								<h4 className="font-semibold mb-2">Payments ({job.payments.length})</h4>
								<div className="space-y-2">
									{job.payments.map((payment) => (
										<div key={payment.id} className="p-3 bg-blue-50 rounded">
											<div className="flex justify-between items-center">
												<div>
													<p className="font-medium">£{payment.amount.toString()}</p>
													<p className="text-sm text-gray-600">
														Status: {payment.status}
													</p>
												</div>
												<div className="text-right">
													<p className="text-sm text-gray-500">
														{new Date(payment.createdAt).toLocaleDateString()}
													</p>
												</div>
											</div>
										</div>
									))}
								</div>
							</div>
						)}

						<div className="flex gap-2">
							<Link
								href={`/jobs/${job.id}`}
								className="bg-blue-600 text-white px-4 py-2 rounded text-sm"
							>
								View Details
							</Link>
						</div>
					</div>
				))}
			</div>

			{jobs.length === 0 && (
				<div className="text-center py-8">
					<p className="text-gray-500">No jobs found.</p>
				</div>
			)}
		</div>
	);
}
