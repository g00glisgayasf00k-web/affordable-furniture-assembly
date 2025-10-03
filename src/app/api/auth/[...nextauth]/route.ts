import NextAuth from "next-auth";
import Google from "next-auth/providers/google";
import Credentials from "next-auth/providers/credentials";
import { PrismaAdapter } from "@auth/prisma-adapter";
import { prisma } from "@/lib/prisma";
import bcrypt from "bcryptjs";

export const authOptions = {
	adapter: PrismaAdapter(prisma),
	providers: [
		Credentials({
			name: "Credentials",
			credentials: {
				email: { label: "Email", type: "email" },
				password: { label: "Password", type: "password" },
			},
			async authorize(credentials) {
				if (!credentials?.email || !credentials?.password) return null;
				const user = await prisma.user.findUnique({ where: { email: credentials.email } });
				if (!user?.passwordHash) return null;
				const valid = await bcrypt.compare(credentials.password, user.passwordHash);
				if (!valid) return null;
				return { id: user.id, email: user.email, name: user.name, role: user.role } as any;
			},
		}),
		Google,
	],
	callbacks: {
		session: async ({ session, token, user }) => {
			if (session?.user) {
				(session.user as any).id = user?.id ?? token.sub;
				(session.user as any).role = (user as any)?.role ?? (token as any)?.role;
			}
			return session;
		},
		jwt: async ({ token, user }) => {
			if (user) {
				(token as any).role = (user as any).role;
			}
			return token;
		},
	},
	pages: {
		SignIn: "/signin",
	},
	session: { strategy: "jwt" },
	secret: process.env.NEXTAUTH_SECRET,
};

const handler = NextAuth(authOptions as any);
export { handler as GET, handler as POST };
