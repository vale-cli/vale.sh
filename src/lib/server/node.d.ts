// The Node built-ins the server code uses, without all of @types/node.
declare module 'node:dns/promises' {
	export function lookup(
		host: string,
		options: { all: true; verbatim?: boolean }
	): Promise<{ address: string; family: number }[]>;
}

declare module 'node:net' {
	export function isIP(input: string): 0 | 4 | 6;
	export class BlockList {
		addSubnet(net: string, prefix: number, type?: 'ipv4' | 'ipv6'): void;
		check(address: string, type?: 'ipv4' | 'ipv6'): boolean;
	}
}
