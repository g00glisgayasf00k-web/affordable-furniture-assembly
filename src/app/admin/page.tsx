import { auth } from "next-auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import Link from "next/link";

async function getStats() {
	const [users, jobs, payments, quotes] = await Promise.all([
		prisma.user.count(),
		prisma.jobRequest.count(),
		prisma.payment.count(),
		prisma.quote.count(),
	]);

	const recentJobs = await prisma.jobRequest.findMany({
		take: 5,
		orderBy: { createdAt: "desc" },
		include: {
			customer: { select: { name: true, email: true } },
			category: true,
			quotes: { take: 1, include: { tradesperson: { select: { name: true } } } },
		},
	});

	return { users, jobs, payments, quotes, recentJobs };
}

export default async function AdminPage() {
	const session = await auth();
	if (!session?.user || (session.user as any).role !== "ADMIN") {
		redirect("/signin");
	}

	const { users, jobs, payments, quotes, recentJobs } = await getStats();

	return (
		<div className="max-w-7xl mx-auto py-10">
			<h1 className="text-3xl font-semibold mb-8">Admin Dashboard</h1>

			{/* Stats Cards */}
			<div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
				<div className="bg-white border rounded-lg p-6">
					<h3 className="text-lg font-semibold text-gray-700">Total Users</h3>
					<p className="text-3xl font-bold text-blue-600">{users}</p>
				</div>
				<div className="bg-white border rounded-lg p-6">
					<h3 className="text-lg font-semibold text-gray-700">Total Jobs</h3>
					<p className="text-3xl font-bold text-green-600">{jobs}</p>
				</div>
				<div className="bg-white border rounded-lg p-6">
					<h3 className="text-lg font-semibold text-gray-700">Total Quotes</h3>
					<p className="text-3xl font-bold text-purple-600">{quotes}</p>
				</div>
				<div className="bg-white border rounded-lg p-6">
					<h3 className="text-lg font-semibold text-gray-700">Total Payments</h3>
					<p className="text-3xl font-bold text-orange-600">{payments}</p>
				</div>
			</div>

			{/* Quick Actions */}
			<div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
				<Link
					href="/admin/users"
					className="bg-blue-600 text-white p-6 rounded-lg hover:bg-blue-700 transition-colors"
				>
					<h3 className="text-xl font-semibold mb-2">Manage Users</h3>
					<p className="text-blue-100">View and manage user accounts</p>
				</Link>
				<Link
					href="/admin/jobs"
					className="bg-green-600 text-white p-6 rounded-lg hover:bg-green-700 transition-colors"
				>
					<h3 className="text-xl font-semibold mb-2">Manage Jobs</h3>
					<p className="text-green-100">View and manage job requests</p>
				</Link>
				<Link
					href="/admin/payments"
					className="bg-purple-600 text-white p-6 rounded-lg hover:bg-purple-700 transition-colors"
				>
					<h3 className="text-xl font-semibold mb-2">Manage Payments</h3>
					<p className="text-purple-100">View and manage payment records</p>
				</Link>
			</div>

			{/* Recent Jobs */}
			<div className="bg-white border rounded-lg p-6">
				<h2 className="text-xl font-semibold mb-4">Recent Jobs</h2>
				{recentJobs.length === 0 ? (
					<p className="text-gray-500">No jobs found.</p>
				) : (
					<div className="space-y-4">
						{recentJobs.map((job) => (
							<div key={job.id} className="border-b pb-4 last:border-b-0">
								<div className="flex justify-between items-start">
									<div>
										<h3 className="font-semibold">{job.title}</h3>
										<p className="text-gray-600">
											by {job.customer.name || job.customer.email}
										</p>
										<p className="text-sm text-gray-500">
											{job.category.name} • {job.location}
										</p>
									</div>
									<div className="text-right">
										<p className="font-semibold">£{job.budget.toString()}</p>
										<p className="text-sm text-gray-500">
											{new Date(job.createdAt).toLocaleDateString()}
										</p>
										{job.quotes.length > 0 && (
											<p className="text-sm text-green-600">
												{job.quotes.length} quote(s)
											</p>
										)}
									</div>
								</div>
							</div>
						))}
					</div>
				)}
			</div>
		</div>
	);
}
