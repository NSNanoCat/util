import assert from "node:assert";
import { describe, it } from "node:test";
import { Lodash as _ } from "../polyfill/Lodash.mjs";

describe("Lodash.update", () => {
	it("应该转换已有值并返回原对象引用", () => {
		const object = { count: 2 };
		let calls = 0;
		const result = _.update(object, "count", current => {
			calls++;
			assert.strictEqual(current, 2);
			return current * current;
		});
		assert.strictEqual(result, object);
		assert.deepStrictEqual(object, { count: 4 });
		assert.strictEqual(calls, 1);
	});

	it("当前值为 undefined 时仍应调用一次 updater", () => {
		const object = { value: undefined };
		let calls = 0;
		_.update(object, "value", current => {
			calls++;
			assert.strictEqual(current, undefined);
			return "created";
		});
		assert.deepStrictEqual(object, { value: "created" });
		assert.strictEqual(calls, 1);
	});

	it("应该按 set 的规则创建缺失对象和数字索引数组", () => {
		const object = {};
		_.update(object, "collection.items[0].value", current => current ?? 1);
		assert.deepStrictEqual(object, { collection: { items: [{ value: 1 }] } });
	});

	for (const [name, path, expected] of [
		["点路径", "a.b", { a: { b: 1 } }],
		["数组下标路径", "a[0].b", { a: [{ b: 1 }] }],
		["路径数组", ["a", "0", "b"], { a: [{ b: 1 }] }],
	]) {
		it(`应该支持${name}`, () => {
			const object = {};
			_.update(object, path, () => 1);
			assert.deepStrictEqual(object, expected);
		});
	}

	it("应该只修改目标路径并保持其他分支引用", () => {
		const untouched = { value: 1 };
		const oldBranch = { value: 2 };
		const object = { target: oldBranch, untouched };
		const newBranch = { value: 3 };
		_.update(object, "target", () => newBranch);
		assert.strictEqual(object.target, newBranch);
		assert.strictEqual(object.untouched, untouched);
		assert.notStrictEqual(object.target, oldBranch);
		assert.deepStrictEqual(object.untouched, { value: 1 });
	});

	it("应该原样写回 updater 返回的 undefined、数组和对象", () => {
		const array = [1, 2];
		const nested = { value: 1 };
		const object = { array: null, nested: null, missing: "old" };
		_.update(object, "array", () => array);
		_.update(object, "nested", () => nested);
		_.update(object, "missing", () => undefined);
		assert.strictEqual(object.array, array);
		assert.strictEqual(object.nested, nested);
		assert.strictEqual(object.missing, undefined);
		assert.ok("missing" in object);
	});

	it("应该向外抛出 updater 异常且不写入路径", () => {
		const object = { value: 1 };
		const error = new Error("updater failed");
		assert.throws(
			() =>
				_.update(object, "value", () => {
					throw error;
				}),
			thrown => thrown === error,
		);
		assert.deepStrictEqual(object, { value: 1 });
	});

	it("前置插入应保留已有项引用及相对顺序", () => {
		const first = { id: "first" };
		const second = { id: "second" };
		const added = { id: "added" };
		const originalItems = [first, second];
		const shelf = { items: originalItems };
		_.update(shelf, "items", current => [added, ...(current ?? [])]);
		assert.deepStrictEqual(shelf.items, [added, first, second]);
		assert.notStrictEqual(shelf.items, originalItems);
		assert.strictEqual(shelf.items[1], first);
		assert.strictEqual(shelf.items[2], second);
	});

	it("没有新增时应保留原数组引用", () => {
		const items = [{ id: "existing" }];
		const shelf = { items };
		const additions = [];
		_.update(shelf, "items", current => (additions.length ? [...additions, ...(current ?? [])] : current));
		assert.strictEqual(shelf.items, items);
	});

	it("set 写入数组下标应该覆盖首项而不是插入", () => {
		const original = { id: "original" };
		const replacement = { id: "replacement" };
		const shelf = { items: [original, { id: "second" }] };
		_.set(shelf, "items.0", replacement);
		assert.deepStrictEqual(shelf.items, [replacement, { id: "second" }]);
		assert.strictEqual(shelf.items.length, 2);
	});
});
