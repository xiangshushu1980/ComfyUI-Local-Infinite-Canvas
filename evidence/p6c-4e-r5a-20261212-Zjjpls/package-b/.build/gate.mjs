var __defProp = Object.defineProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};

// packages/server/src/models/strata-runtime-contract.ts
import { createHash } from "node:crypto";
import { execFile as execFile2 } from "node:child_process";
import { promisify as promisify2 } from "node:util";
import { readFile as readFile3, lstat, realpath, open } from "node:fs/promises";
import { constants as constants2 } from "node:fs";
import { isAbsolute, dirname as dirname2, resolve as resolve2 } from "node:path";

// node_modules/zod/v3/external.js
var external_exports = {};
__export(external_exports, {
  BRAND: () => BRAND,
  DIRTY: () => DIRTY,
  EMPTY_PATH: () => EMPTY_PATH,
  INVALID: () => INVALID,
  NEVER: () => NEVER,
  OK: () => OK,
  ParseStatus: () => ParseStatus,
  Schema: () => ZodType,
  ZodAny: () => ZodAny,
  ZodArray: () => ZodArray,
  ZodBigInt: () => ZodBigInt,
  ZodBoolean: () => ZodBoolean,
  ZodBranded: () => ZodBranded,
  ZodCatch: () => ZodCatch,
  ZodDate: () => ZodDate,
  ZodDefault: () => ZodDefault,
  ZodDiscriminatedUnion: () => ZodDiscriminatedUnion,
  ZodEffects: () => ZodEffects,
  ZodEnum: () => ZodEnum,
  ZodError: () => ZodError,
  ZodFirstPartyTypeKind: () => ZodFirstPartyTypeKind,
  ZodFunction: () => ZodFunction,
  ZodIntersection: () => ZodIntersection,
  ZodIssueCode: () => ZodIssueCode,
  ZodLazy: () => ZodLazy,
  ZodLiteral: () => ZodLiteral,
  ZodMap: () => ZodMap,
  ZodNaN: () => ZodNaN,
  ZodNativeEnum: () => ZodNativeEnum,
  ZodNever: () => ZodNever,
  ZodNull: () => ZodNull,
  ZodNullable: () => ZodNullable,
  ZodNumber: () => ZodNumber,
  ZodObject: () => ZodObject,
  ZodOptional: () => ZodOptional,
  ZodParsedType: () => ZodParsedType,
  ZodPipeline: () => ZodPipeline,
  ZodPromise: () => ZodPromise,
  ZodReadonly: () => ZodReadonly,
  ZodRecord: () => ZodRecord,
  ZodSchema: () => ZodType,
  ZodSet: () => ZodSet,
  ZodString: () => ZodString,
  ZodSymbol: () => ZodSymbol,
  ZodTransformer: () => ZodEffects,
  ZodTuple: () => ZodTuple,
  ZodType: () => ZodType,
  ZodUndefined: () => ZodUndefined,
  ZodUnion: () => ZodUnion,
  ZodUnknown: () => ZodUnknown,
  ZodVoid: () => ZodVoid,
  addIssueToContext: () => addIssueToContext,
  any: () => anyType,
  array: () => arrayType,
  bigint: () => bigIntType,
  boolean: () => booleanType,
  coerce: () => coerce,
  custom: () => custom,
  date: () => dateType,
  datetimeRegex: () => datetimeRegex,
  defaultErrorMap: () => en_default,
  discriminatedUnion: () => discriminatedUnionType,
  effect: () => effectsType,
  enum: () => enumType,
  function: () => functionType,
  getErrorMap: () => getErrorMap,
  getParsedType: () => getParsedType,
  instanceof: () => instanceOfType,
  intersection: () => intersectionType,
  isAborted: () => isAborted,
  isAsync: () => isAsync,
  isDirty: () => isDirty,
  isValid: () => isValid,
  late: () => late,
  lazy: () => lazyType,
  literal: () => literalType,
  makeIssue: () => makeIssue,
  map: () => mapType,
  nan: () => nanType,
  nativeEnum: () => nativeEnumType,
  never: () => neverType,
  null: () => nullType,
  nullable: () => nullableType,
  number: () => numberType,
  object: () => objectType,
  objectUtil: () => objectUtil,
  oboolean: () => oboolean,
  onumber: () => onumber,
  optional: () => optionalType,
  ostring: () => ostring,
  pipeline: () => pipelineType,
  preprocess: () => preprocessType,
  promise: () => promiseType,
  quotelessJson: () => quotelessJson,
  record: () => recordType,
  set: () => setType,
  setErrorMap: () => setErrorMap,
  strictObject: () => strictObjectType,
  string: () => stringType,
  symbol: () => symbolType,
  transformer: () => effectsType,
  tuple: () => tupleType,
  undefined: () => undefinedType,
  union: () => unionType,
  unknown: () => unknownType,
  util: () => util,
  void: () => voidType
});

// node_modules/zod/v3/helpers/util.js
var util;
(function(util2) {
  util2.assertEqual = (_) => {
  };
  function assertIs(_arg) {
  }
  util2.assertIs = assertIs;
  function assertNever(_x) {
    throw new Error();
  }
  util2.assertNever = assertNever;
  util2.arrayToEnum = (items) => {
    const obj2 = {};
    for (const item of items) {
      obj2[item] = item;
    }
    return obj2;
  };
  util2.getValidEnumValues = (obj2) => {
    const validKeys = util2.objectKeys(obj2).filter((k) => typeof obj2[obj2[k]] !== "number");
    const filtered = {};
    for (const k of validKeys) {
      filtered[k] = obj2[k];
    }
    return util2.objectValues(filtered);
  };
  util2.objectValues = (obj2) => {
    return util2.objectKeys(obj2).map(function(e) {
      return obj2[e];
    });
  };
  util2.objectKeys = typeof Object.keys === "function" ? (obj2) => Object.keys(obj2) : (object) => {
    const keys = [];
    for (const key in object) {
      if (Object.prototype.hasOwnProperty.call(object, key)) {
        keys.push(key);
      }
    }
    return keys;
  };
  util2.find = (arr, checker) => {
    for (const item of arr) {
      if (checker(item))
        return item;
    }
    return void 0;
  };
  util2.isInteger = typeof Number.isInteger === "function" ? (val) => Number.isInteger(val) : (val) => typeof val === "number" && Number.isFinite(val) && Math.floor(val) === val;
  function joinValues(array, separator = " | ") {
    return array.map((val) => typeof val === "string" ? `'${val}'` : val).join(separator);
  }
  util2.joinValues = joinValues;
  util2.jsonStringifyReplacer = (_, value) => {
    if (typeof value === "bigint") {
      return value.toString();
    }
    return value;
  };
})(util || (util = {}));
var objectUtil;
(function(objectUtil2) {
  objectUtil2.mergeShapes = (first, second) => {
    return {
      ...first,
      ...second
      // second overwrites first
    };
  };
})(objectUtil || (objectUtil = {}));
var ZodParsedType = util.arrayToEnum([
  "string",
  "nan",
  "number",
  "integer",
  "float",
  "boolean",
  "date",
  "bigint",
  "symbol",
  "function",
  "undefined",
  "null",
  "array",
  "object",
  "unknown",
  "promise",
  "void",
  "never",
  "map",
  "set"
]);
var getParsedType = (data) => {
  const t = typeof data;
  switch (t) {
    case "undefined":
      return ZodParsedType.undefined;
    case "string":
      return ZodParsedType.string;
    case "number":
      return Number.isNaN(data) ? ZodParsedType.nan : ZodParsedType.number;
    case "boolean":
      return ZodParsedType.boolean;
    case "function":
      return ZodParsedType.function;
    case "bigint":
      return ZodParsedType.bigint;
    case "symbol":
      return ZodParsedType.symbol;
    case "object":
      if (Array.isArray(data)) {
        return ZodParsedType.array;
      }
      if (data === null) {
        return ZodParsedType.null;
      }
      if (data.then && typeof data.then === "function" && data.catch && typeof data.catch === "function") {
        return ZodParsedType.promise;
      }
      if (typeof Map !== "undefined" && data instanceof Map) {
        return ZodParsedType.map;
      }
      if (typeof Set !== "undefined" && data instanceof Set) {
        return ZodParsedType.set;
      }
      if (typeof Date !== "undefined" && data instanceof Date) {
        return ZodParsedType.date;
      }
      return ZodParsedType.object;
    default:
      return ZodParsedType.unknown;
  }
};

// node_modules/zod/v3/ZodError.js
var ZodIssueCode = util.arrayToEnum([
  "invalid_type",
  "invalid_literal",
  "custom",
  "invalid_union",
  "invalid_union_discriminator",
  "invalid_enum_value",
  "unrecognized_keys",
  "invalid_arguments",
  "invalid_return_type",
  "invalid_date",
  "invalid_string",
  "too_small",
  "too_big",
  "invalid_intersection_types",
  "not_multiple_of",
  "not_finite"
]);
var quotelessJson = (obj2) => {
  const json = JSON.stringify(obj2, null, 2);
  return json.replace(/"([^"]+)":/g, "$1:");
};
var ZodError = class _ZodError extends Error {
  get errors() {
    return this.issues;
  }
  constructor(issues) {
    super();
    this.issues = [];
    this.addIssue = (sub) => {
      this.issues = [...this.issues, sub];
    };
    this.addIssues = (subs = []) => {
      this.issues = [...this.issues, ...subs];
    };
    const actualProto = new.target.prototype;
    if (Object.setPrototypeOf) {
      Object.setPrototypeOf(this, actualProto);
    } else {
      this.__proto__ = actualProto;
    }
    this.name = "ZodError";
    this.issues = issues;
  }
  format(_mapper) {
    const mapper = _mapper || function(issue) {
      return issue.message;
    };
    const fieldErrors = { _errors: [] };
    const processError = (error) => {
      for (const issue of error.issues) {
        if (issue.code === "invalid_union") {
          issue.unionErrors.map(processError);
        } else if (issue.code === "invalid_return_type") {
          processError(issue.returnTypeError);
        } else if (issue.code === "invalid_arguments") {
          processError(issue.argumentsError);
        } else if (issue.path.length === 0) {
          fieldErrors._errors.push(mapper(issue));
        } else {
          let curr = fieldErrors;
          let i = 0;
          while (i < issue.path.length) {
            const el = issue.path[i];
            const terminal = i === issue.path.length - 1;
            if (!terminal) {
              curr[el] = curr[el] || { _errors: [] };
            } else {
              curr[el] = curr[el] || { _errors: [] };
              curr[el]._errors.push(mapper(issue));
            }
            curr = curr[el];
            i++;
          }
        }
      }
    };
    processError(this);
    return fieldErrors;
  }
  static assert(value) {
    if (!(value instanceof _ZodError)) {
      throw new Error(`Not a ZodError: ${value}`);
    }
  }
  toString() {
    return this.message;
  }
  get message() {
    return JSON.stringify(this.issues, util.jsonStringifyReplacer, 2);
  }
  get isEmpty() {
    return this.issues.length === 0;
  }
  flatten(mapper = (issue) => issue.message) {
    const fieldErrors = {};
    const formErrors = [];
    for (const sub of this.issues) {
      if (sub.path.length > 0) {
        const firstEl = sub.path[0];
        fieldErrors[firstEl] = fieldErrors[firstEl] || [];
        fieldErrors[firstEl].push(mapper(sub));
      } else {
        formErrors.push(mapper(sub));
      }
    }
    return { formErrors, fieldErrors };
  }
  get formErrors() {
    return this.flatten();
  }
};
ZodError.create = (issues) => {
  const error = new ZodError(issues);
  return error;
};

// node_modules/zod/v3/locales/en.js
var errorMap = (issue, _ctx) => {
  let message;
  switch (issue.code) {
    case ZodIssueCode.invalid_type:
      if (issue.received === ZodParsedType.undefined) {
        message = "Required";
      } else {
        message = `Expected ${issue.expected}, received ${issue.received}`;
      }
      break;
    case ZodIssueCode.invalid_literal:
      message = `Invalid literal value, expected ${JSON.stringify(issue.expected, util.jsonStringifyReplacer)}`;
      break;
    case ZodIssueCode.unrecognized_keys:
      message = `Unrecognized key(s) in object: ${util.joinValues(issue.keys, ", ")}`;
      break;
    case ZodIssueCode.invalid_union:
      message = `Invalid input`;
      break;
    case ZodIssueCode.invalid_union_discriminator:
      message = `Invalid discriminator value. Expected ${util.joinValues(issue.options)}`;
      break;
    case ZodIssueCode.invalid_enum_value:
      message = `Invalid enum value. Expected ${util.joinValues(issue.options)}, received '${issue.received}'`;
      break;
    case ZodIssueCode.invalid_arguments:
      message = `Invalid function arguments`;
      break;
    case ZodIssueCode.invalid_return_type:
      message = `Invalid function return type`;
      break;
    case ZodIssueCode.invalid_date:
      message = `Invalid date`;
      break;
    case ZodIssueCode.invalid_string:
      if (typeof issue.validation === "object") {
        if ("includes" in issue.validation) {
          message = `Invalid input: must include "${issue.validation.includes}"`;
          if (typeof issue.validation.position === "number") {
            message = `${message} at one or more positions greater than or equal to ${issue.validation.position}`;
          }
        } else if ("startsWith" in issue.validation) {
          message = `Invalid input: must start with "${issue.validation.startsWith}"`;
        } else if ("endsWith" in issue.validation) {
          message = `Invalid input: must end with "${issue.validation.endsWith}"`;
        } else {
          util.assertNever(issue.validation);
        }
      } else if (issue.validation !== "regex") {
        message = `Invalid ${issue.validation}`;
      } else {
        message = "Invalid";
      }
      break;
    case ZodIssueCode.too_small:
      if (issue.type === "array")
        message = `Array must contain ${issue.exact ? "exactly" : issue.inclusive ? `at least` : `more than`} ${issue.minimum} element(s)`;
      else if (issue.type === "string")
        message = `String must contain ${issue.exact ? "exactly" : issue.inclusive ? `at least` : `over`} ${issue.minimum} character(s)`;
      else if (issue.type === "number")
        message = `Number must be ${issue.exact ? `exactly equal to ` : issue.inclusive ? `greater than or equal to ` : `greater than `}${issue.minimum}`;
      else if (issue.type === "bigint")
        message = `Number must be ${issue.exact ? `exactly equal to ` : issue.inclusive ? `greater than or equal to ` : `greater than `}${issue.minimum}`;
      else if (issue.type === "date")
        message = `Date must be ${issue.exact ? `exactly equal to ` : issue.inclusive ? `greater than or equal to ` : `greater than `}${new Date(Number(issue.minimum))}`;
      else
        message = "Invalid input";
      break;
    case ZodIssueCode.too_big:
      if (issue.type === "array")
        message = `Array must contain ${issue.exact ? `exactly` : issue.inclusive ? `at most` : `less than`} ${issue.maximum} element(s)`;
      else if (issue.type === "string")
        message = `String must contain ${issue.exact ? `exactly` : issue.inclusive ? `at most` : `under`} ${issue.maximum} character(s)`;
      else if (issue.type === "number")
        message = `Number must be ${issue.exact ? `exactly` : issue.inclusive ? `less than or equal to` : `less than`} ${issue.maximum}`;
      else if (issue.type === "bigint")
        message = `BigInt must be ${issue.exact ? `exactly` : issue.inclusive ? `less than or equal to` : `less than`} ${issue.maximum}`;
      else if (issue.type === "date")
        message = `Date must be ${issue.exact ? `exactly` : issue.inclusive ? `smaller than or equal to` : `smaller than`} ${new Date(Number(issue.maximum))}`;
      else
        message = "Invalid input";
      break;
    case ZodIssueCode.custom:
      message = `Invalid input`;
      break;
    case ZodIssueCode.invalid_intersection_types:
      message = `Intersection results could not be merged`;
      break;
    case ZodIssueCode.not_multiple_of:
      message = `Number must be a multiple of ${issue.multipleOf}`;
      break;
    case ZodIssueCode.not_finite:
      message = "Number must be finite";
      break;
    default:
      message = _ctx.defaultError;
      util.assertNever(issue);
  }
  return { message };
};
var en_default = errorMap;

// node_modules/zod/v3/errors.js
var overrideErrorMap = en_default;
function setErrorMap(map) {
  overrideErrorMap = map;
}
function getErrorMap() {
  return overrideErrorMap;
}

// node_modules/zod/v3/helpers/parseUtil.js
var makeIssue = (params) => {
  const { data, path, errorMaps, issueData } = params;
  const fullPath = [...path, ...issueData.path || []];
  const fullIssue = {
    ...issueData,
    path: fullPath
  };
  if (issueData.message !== void 0) {
    return {
      ...issueData,
      path: fullPath,
      message: issueData.message
    };
  }
  let errorMessage = "";
  const maps = errorMaps.filter((m) => !!m).slice().reverse();
  for (const map of maps) {
    errorMessage = map(fullIssue, { data, defaultError: errorMessage }).message;
  }
  return {
    ...issueData,
    path: fullPath,
    message: errorMessage
  };
};
var EMPTY_PATH = [];
function addIssueToContext(ctx, issueData) {
  const overrideMap = getErrorMap();
  const issue = makeIssue({
    issueData,
    data: ctx.data,
    path: ctx.path,
    errorMaps: [
      ctx.common.contextualErrorMap,
      // contextual error map is first priority
      ctx.schemaErrorMap,
      // then schema-bound map if available
      overrideMap,
      // then global override map
      overrideMap === en_default ? void 0 : en_default
      // then global default map
    ].filter((x) => !!x)
  });
  ctx.common.issues.push(issue);
}
var ParseStatus = class _ParseStatus {
  constructor() {
    this.value = "valid";
  }
  dirty() {
    if (this.value === "valid")
      this.value = "dirty";
  }
  abort() {
    if (this.value !== "aborted")
      this.value = "aborted";
  }
  static mergeArray(status, results) {
    const arrayValue = [];
    for (const s of results) {
      if (s.status === "aborted")
        return INVALID;
      if (s.status === "dirty")
        status.dirty();
      arrayValue.push(s.value);
    }
    return { status: status.value, value: arrayValue };
  }
  static async mergeObjectAsync(status, pairs) {
    const syncPairs = [];
    for (const pair of pairs) {
      const key = await pair.key;
      const value = await pair.value;
      syncPairs.push({
        key,
        value
      });
    }
    return _ParseStatus.mergeObjectSync(status, syncPairs);
  }
  static mergeObjectSync(status, pairs) {
    const finalObject = {};
    for (const pair of pairs) {
      const { key, value } = pair;
      if (key.status === "aborted")
        return INVALID;
      if (value.status === "aborted")
        return INVALID;
      if (key.status === "dirty")
        status.dirty();
      if (value.status === "dirty")
        status.dirty();
      if (key.value !== "__proto__" && (typeof value.value !== "undefined" || pair.alwaysSet)) {
        finalObject[key.value] = value.value;
      }
    }
    return { status: status.value, value: finalObject };
  }
};
var INVALID = Object.freeze({
  status: "aborted"
});
var DIRTY = (value) => ({ status: "dirty", value });
var OK = (value) => ({ status: "valid", value });
var isAborted = (x) => x.status === "aborted";
var isDirty = (x) => x.status === "dirty";
var isValid = (x) => x.status === "valid";
var isAsync = (x) => typeof Promise !== "undefined" && x instanceof Promise;

// node_modules/zod/v3/helpers/errorUtil.js
var errorUtil;
(function(errorUtil2) {
  errorUtil2.errToObj = (message) => typeof message === "string" ? { message } : message || {};
  errorUtil2.toString = (message) => typeof message === "string" ? message : message?.message;
})(errorUtil || (errorUtil = {}));

// node_modules/zod/v3/types.js
var ParseInputLazyPath = class {
  constructor(parent, value, path, key) {
    this._cachedPath = [];
    this.parent = parent;
    this.data = value;
    this._path = path;
    this._key = key;
  }
  get path() {
    if (!this._cachedPath.length) {
      if (Array.isArray(this._key)) {
        this._cachedPath.push(...this._path, ...this._key);
      } else {
        this._cachedPath.push(...this._path, this._key);
      }
    }
    return this._cachedPath;
  }
};
var handleResult = (ctx, result) => {
  if (isValid(result)) {
    return { success: true, data: result.value };
  } else {
    if (!ctx.common.issues.length) {
      throw new Error("Validation failed but no issues detected.");
    }
    return {
      success: false,
      get error() {
        if (this._error)
          return this._error;
        const error = new ZodError(ctx.common.issues);
        this._error = error;
        return this._error;
      }
    };
  }
};
function processCreateParams(params) {
  if (!params)
    return {};
  const { errorMap: errorMap2, invalid_type_error, required_error, description } = params;
  if (errorMap2 && (invalid_type_error || required_error)) {
    throw new Error(`Can't use "invalid_type_error" or "required_error" in conjunction with custom error map.`);
  }
  if (errorMap2)
    return { errorMap: errorMap2, description };
  const customMap = (iss, ctx) => {
    const { message } = params;
    if (iss.code === "invalid_enum_value") {
      return { message: message ?? ctx.defaultError };
    }
    if (typeof ctx.data === "undefined") {
      return { message: message ?? required_error ?? ctx.defaultError };
    }
    if (iss.code !== "invalid_type")
      return { message: ctx.defaultError };
    return { message: message ?? invalid_type_error ?? ctx.defaultError };
  };
  return { errorMap: customMap, description };
}
var ZodType = class {
  get description() {
    return this._def.description;
  }
  _getType(input) {
    return getParsedType(input.data);
  }
  _getOrReturnCtx(input, ctx) {
    return ctx || {
      common: input.parent.common,
      data: input.data,
      parsedType: getParsedType(input.data),
      schemaErrorMap: this._def.errorMap,
      path: input.path,
      parent: input.parent
    };
  }
  _processInputParams(input) {
    return {
      status: new ParseStatus(),
      ctx: {
        common: input.parent.common,
        data: input.data,
        parsedType: getParsedType(input.data),
        schemaErrorMap: this._def.errorMap,
        path: input.path,
        parent: input.parent
      }
    };
  }
  _parseSync(input) {
    const result = this._parse(input);
    if (isAsync(result)) {
      throw new Error("Synchronous parse encountered promise.");
    }
    return result;
  }
  _parseAsync(input) {
    const result = this._parse(input);
    return Promise.resolve(result);
  }
  parse(data, params) {
    const result = this.safeParse(data, params);
    if (result.success)
      return result.data;
    throw result.error;
  }
  safeParse(data, params) {
    const ctx = {
      common: {
        issues: [],
        async: params?.async ?? false,
        contextualErrorMap: params?.errorMap
      },
      path: params?.path || [],
      schemaErrorMap: this._def.errorMap,
      parent: null,
      data,
      parsedType: getParsedType(data)
    };
    const result = this._parseSync({ data, path: ctx.path, parent: ctx });
    return handleResult(ctx, result);
  }
  "~validate"(data) {
    const ctx = {
      common: {
        issues: [],
        async: !!this["~standard"].async
      },
      path: [],
      schemaErrorMap: this._def.errorMap,
      parent: null,
      data,
      parsedType: getParsedType(data)
    };
    if (!this["~standard"].async) {
      try {
        const result = this._parseSync({ data, path: [], parent: ctx });
        return isValid(result) ? {
          value: result.value
        } : {
          issues: ctx.common.issues
        };
      } catch (err) {
        if (err?.message?.toLowerCase()?.includes("encountered")) {
          this["~standard"].async = true;
        }
        ctx.common = {
          issues: [],
          async: true
        };
      }
    }
    return this._parseAsync({ data, path: [], parent: ctx }).then((result) => isValid(result) ? {
      value: result.value
    } : {
      issues: ctx.common.issues
    });
  }
  async parseAsync(data, params) {
    const result = await this.safeParseAsync(data, params);
    if (result.success)
      return result.data;
    throw result.error;
  }
  async safeParseAsync(data, params) {
    const ctx = {
      common: {
        issues: [],
        contextualErrorMap: params?.errorMap,
        async: true
      },
      path: params?.path || [],
      schemaErrorMap: this._def.errorMap,
      parent: null,
      data,
      parsedType: getParsedType(data)
    };
    const maybeAsyncResult = this._parse({ data, path: ctx.path, parent: ctx });
    const result = await (isAsync(maybeAsyncResult) ? maybeAsyncResult : Promise.resolve(maybeAsyncResult));
    return handleResult(ctx, result);
  }
  refine(check, message) {
    const getIssueProperties = (val) => {
      if (typeof message === "string" || typeof message === "undefined") {
        return { message };
      } else if (typeof message === "function") {
        return message(val);
      } else {
        return message;
      }
    };
    return this._refinement((val, ctx) => {
      const result = check(val);
      const setError = () => ctx.addIssue({
        code: ZodIssueCode.custom,
        ...getIssueProperties(val)
      });
      if (typeof Promise !== "undefined" && result instanceof Promise) {
        return result.then((data) => {
          if (!data) {
            setError();
            return false;
          } else {
            return true;
          }
        });
      }
      if (!result) {
        setError();
        return false;
      } else {
        return true;
      }
    });
  }
  refinement(check, refinementData) {
    return this._refinement((val, ctx) => {
      if (!check(val)) {
        ctx.addIssue(typeof refinementData === "function" ? refinementData(val, ctx) : refinementData);
        return false;
      } else {
        return true;
      }
    });
  }
  _refinement(refinement) {
    return new ZodEffects({
      schema: this,
      typeName: ZodFirstPartyTypeKind.ZodEffects,
      effect: { type: "refinement", refinement }
    });
  }
  superRefine(refinement) {
    return this._refinement(refinement);
  }
  constructor(def) {
    this.spa = this.safeParseAsync;
    this._def = def;
    this.parse = this.parse.bind(this);
    this.safeParse = this.safeParse.bind(this);
    this.parseAsync = this.parseAsync.bind(this);
    this.safeParseAsync = this.safeParseAsync.bind(this);
    this.spa = this.spa.bind(this);
    this.refine = this.refine.bind(this);
    this.refinement = this.refinement.bind(this);
    this.superRefine = this.superRefine.bind(this);
    this.optional = this.optional.bind(this);
    this.nullable = this.nullable.bind(this);
    this.nullish = this.nullish.bind(this);
    this.array = this.array.bind(this);
    this.promise = this.promise.bind(this);
    this.or = this.or.bind(this);
    this.and = this.and.bind(this);
    this.transform = this.transform.bind(this);
    this.brand = this.brand.bind(this);
    this.default = this.default.bind(this);
    this.catch = this.catch.bind(this);
    this.describe = this.describe.bind(this);
    this.pipe = this.pipe.bind(this);
    this.readonly = this.readonly.bind(this);
    this.isNullable = this.isNullable.bind(this);
    this.isOptional = this.isOptional.bind(this);
    this["~standard"] = {
      version: 1,
      vendor: "zod",
      validate: (data) => this["~validate"](data)
    };
  }
  optional() {
    return ZodOptional.create(this, this._def);
  }
  nullable() {
    return ZodNullable.create(this, this._def);
  }
  nullish() {
    return this.nullable().optional();
  }
  array() {
    return ZodArray.create(this);
  }
  promise() {
    return ZodPromise.create(this, this._def);
  }
  or(option) {
    return ZodUnion.create([this, option], this._def);
  }
  and(incoming) {
    return ZodIntersection.create(this, incoming, this._def);
  }
  transform(transform) {
    return new ZodEffects({
      ...processCreateParams(this._def),
      schema: this,
      typeName: ZodFirstPartyTypeKind.ZodEffects,
      effect: { type: "transform", transform }
    });
  }
  default(def) {
    const defaultValueFunc = typeof def === "function" ? def : () => def;
    return new ZodDefault({
      ...processCreateParams(this._def),
      innerType: this,
      defaultValue: defaultValueFunc,
      typeName: ZodFirstPartyTypeKind.ZodDefault
    });
  }
  brand() {
    return new ZodBranded({
      typeName: ZodFirstPartyTypeKind.ZodBranded,
      type: this,
      ...processCreateParams(this._def)
    });
  }
  catch(def) {
    const catchValueFunc = typeof def === "function" ? def : () => def;
    return new ZodCatch({
      ...processCreateParams(this._def),
      innerType: this,
      catchValue: catchValueFunc,
      typeName: ZodFirstPartyTypeKind.ZodCatch
    });
  }
  describe(description) {
    const This = this.constructor;
    return new This({
      ...this._def,
      description
    });
  }
  pipe(target) {
    return ZodPipeline.create(this, target);
  }
  readonly() {
    return ZodReadonly.create(this);
  }
  isOptional() {
    return this.safeParse(void 0).success;
  }
  isNullable() {
    return this.safeParse(null).success;
  }
};
var cuidRegex = /^c[^\s-]{8,}$/i;
var cuid2Regex = /^[0-9a-z]+$/;
var ulidRegex = /^[0-9A-HJKMNP-TV-Z]{26}$/i;
var uuidRegex = /^[0-9a-fA-F]{8}\b-[0-9a-fA-F]{4}\b-[0-9a-fA-F]{4}\b-[0-9a-fA-F]{4}\b-[0-9a-fA-F]{12}$/i;
var nanoidRegex = /^[a-z0-9_-]{21}$/i;
var jwtRegex = /^[A-Za-z0-9-_]+\.[A-Za-z0-9-_]+\.[A-Za-z0-9-_]*$/;
var durationRegex = /^[-+]?P(?!$)(?:(?:[-+]?\d+Y)|(?:[-+]?\d+[.,]\d+Y$))?(?:(?:[-+]?\d+M)|(?:[-+]?\d+[.,]\d+M$))?(?:(?:[-+]?\d+W)|(?:[-+]?\d+[.,]\d+W$))?(?:(?:[-+]?\d+D)|(?:[-+]?\d+[.,]\d+D$))?(?:T(?=[\d+-])(?:(?:[-+]?\d+H)|(?:[-+]?\d+[.,]\d+H$))?(?:(?:[-+]?\d+M)|(?:[-+]?\d+[.,]\d+M$))?(?:[-+]?\d+(?:[.,]\d+)?S)?)??$/;
var emailRegex = /^(?!\.)(?!.*\.\.)([A-Z0-9_'+\-\.]*)[A-Z0-9_+-]@([A-Z0-9][A-Z0-9\-]*\.)+[A-Z]{2,}$/i;
var _emojiRegex = `^(\\p{Extended_Pictographic}|\\p{Emoji_Component})+$`;
var emojiRegex;
var ipv4Regex = /^(?:(?:25[0-5]|2[0-4][0-9]|1[0-9][0-9]|[1-9][0-9]|[0-9])\.){3}(?:25[0-5]|2[0-4][0-9]|1[0-9][0-9]|[1-9][0-9]|[0-9])$/;
var ipv4CidrRegex = /^(?:(?:25[0-5]|2[0-4][0-9]|1[0-9][0-9]|[1-9][0-9]|[0-9])\.){3}(?:25[0-5]|2[0-4][0-9]|1[0-9][0-9]|[1-9][0-9]|[0-9])\/(3[0-2]|[12]?[0-9])$/;
var ipv6Regex = /^(([0-9a-fA-F]{1,4}:){7,7}[0-9a-fA-F]{1,4}|([0-9a-fA-F]{1,4}:){1,7}:|([0-9a-fA-F]{1,4}:){1,6}:[0-9a-fA-F]{1,4}|([0-9a-fA-F]{1,4}:){1,5}(:[0-9a-fA-F]{1,4}){1,2}|([0-9a-fA-F]{1,4}:){1,4}(:[0-9a-fA-F]{1,4}){1,3}|([0-9a-fA-F]{1,4}:){1,3}(:[0-9a-fA-F]{1,4}){1,4}|([0-9a-fA-F]{1,4}:){1,2}(:[0-9a-fA-F]{1,4}){1,5}|[0-9a-fA-F]{1,4}:((:[0-9a-fA-F]{1,4}){1,6})|:((:[0-9a-fA-F]{1,4}){1,7}|:)|fe80:(:[0-9a-fA-F]{0,4}){0,4}%[0-9a-zA-Z]{1,}|::(ffff(:0{1,4}){0,1}:){0,1}((25[0-5]|(2[0-4]|1{0,1}[0-9]){0,1}[0-9])\.){3,3}(25[0-5]|(2[0-4]|1{0,1}[0-9]){0,1}[0-9])|([0-9a-fA-F]{1,4}:){1,4}:((25[0-5]|(2[0-4]|1{0,1}[0-9]){0,1}[0-9])\.){3,3}(25[0-5]|(2[0-4]|1{0,1}[0-9]){0,1}[0-9]))$/;
var ipv6CidrRegex = /^(([0-9a-fA-F]{1,4}:){7,7}[0-9a-fA-F]{1,4}|([0-9a-fA-F]{1,4}:){1,7}:|([0-9a-fA-F]{1,4}:){1,6}:[0-9a-fA-F]{1,4}|([0-9a-fA-F]{1,4}:){1,5}(:[0-9a-fA-F]{1,4}){1,2}|([0-9a-fA-F]{1,4}:){1,4}(:[0-9a-fA-F]{1,4}){1,3}|([0-9a-fA-F]{1,4}:){1,3}(:[0-9a-fA-F]{1,4}){1,4}|([0-9a-fA-F]{1,4}:){1,2}(:[0-9a-fA-F]{1,4}){1,5}|[0-9a-fA-F]{1,4}:((:[0-9a-fA-F]{1,4}){1,6})|:((:[0-9a-fA-F]{1,4}){1,7}|:)|fe80:(:[0-9a-fA-F]{0,4}){0,4}%[0-9a-zA-Z]{1,}|::(ffff(:0{1,4}){0,1}:){0,1}((25[0-5]|(2[0-4]|1{0,1}[0-9]){0,1}[0-9])\.){3,3}(25[0-5]|(2[0-4]|1{0,1}[0-9]){0,1}[0-9])|([0-9a-fA-F]{1,4}:){1,4}:((25[0-5]|(2[0-4]|1{0,1}[0-9]){0,1}[0-9])\.){3,3}(25[0-5]|(2[0-4]|1{0,1}[0-9]){0,1}[0-9]))\/(12[0-8]|1[01][0-9]|[1-9]?[0-9])$/;
var base64Regex = /^([0-9a-zA-Z+/]{4})*(([0-9a-zA-Z+/]{2}==)|([0-9a-zA-Z+/]{3}=))?$/;
var base64urlRegex = /^([0-9a-zA-Z-_]{4})*(([0-9a-zA-Z-_]{2}(==)?)|([0-9a-zA-Z-_]{3}(=)?))?$/;
var dateRegexSource = `((\\d\\d[2468][048]|\\d\\d[13579][26]|\\d\\d0[48]|[02468][048]00|[13579][26]00)-02-29|\\d{4}-((0[13578]|1[02])-(0[1-9]|[12]\\d|3[01])|(0[469]|11)-(0[1-9]|[12]\\d|30)|(02)-(0[1-9]|1\\d|2[0-8])))`;
var dateRegex = new RegExp(`^${dateRegexSource}$`);
function timeRegexSource(args) {
  let secondsRegexSource = `[0-5]\\d`;
  if (args.precision) {
    secondsRegexSource = `${secondsRegexSource}\\.\\d{${args.precision}}`;
  } else if (args.precision == null) {
    secondsRegexSource = `${secondsRegexSource}(\\.\\d+)?`;
  }
  const secondsQuantifier = args.precision ? "+" : "?";
  return `([01]\\d|2[0-3]):[0-5]\\d(:${secondsRegexSource})${secondsQuantifier}`;
}
function timeRegex(args) {
  return new RegExp(`^${timeRegexSource(args)}$`);
}
function datetimeRegex(args) {
  let regex = `${dateRegexSource}T${timeRegexSource(args)}`;
  const opts = [];
  opts.push(args.local ? `Z?` : `Z`);
  if (args.offset)
    opts.push(`([+-]\\d{2}:?\\d{2})`);
  regex = `${regex}(${opts.join("|")})`;
  return new RegExp(`^${regex}$`);
}
function isValidIP(ip, version) {
  if ((version === "v4" || !version) && ipv4Regex.test(ip)) {
    return true;
  }
  if ((version === "v6" || !version) && ipv6Regex.test(ip)) {
    return true;
  }
  return false;
}
function isValidJWT(jwt, alg) {
  if (!jwtRegex.test(jwt))
    return false;
  try {
    const [header] = jwt.split(".");
    if (!header)
      return false;
    const base64 = header.replace(/-/g, "+").replace(/_/g, "/").padEnd(header.length + (4 - header.length % 4) % 4, "=");
    const decoded = JSON.parse(atob(base64));
    if (typeof decoded !== "object" || decoded === null)
      return false;
    if ("typ" in decoded && decoded?.typ !== "JWT")
      return false;
    if (!decoded.alg)
      return false;
    if (alg && decoded.alg !== alg)
      return false;
    return true;
  } catch {
    return false;
  }
}
function isValidCidr(ip, version) {
  if ((version === "v4" || !version) && ipv4CidrRegex.test(ip)) {
    return true;
  }
  if ((version === "v6" || !version) && ipv6CidrRegex.test(ip)) {
    return true;
  }
  return false;
}
var ZodString = class _ZodString extends ZodType {
  _parse(input) {
    if (this._def.coerce) {
      input.data = String(input.data);
    }
    const parsedType = this._getType(input);
    if (parsedType !== ZodParsedType.string) {
      const ctx2 = this._getOrReturnCtx(input);
      addIssueToContext(ctx2, {
        code: ZodIssueCode.invalid_type,
        expected: ZodParsedType.string,
        received: ctx2.parsedType
      });
      return INVALID;
    }
    const status = new ParseStatus();
    let ctx = void 0;
    for (const check of this._def.checks) {
      if (check.kind === "min") {
        if (input.data.length < check.value) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            code: ZodIssueCode.too_small,
            minimum: check.value,
            type: "string",
            inclusive: true,
            exact: false,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "max") {
        if (input.data.length > check.value) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            code: ZodIssueCode.too_big,
            maximum: check.value,
            type: "string",
            inclusive: true,
            exact: false,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "length") {
        const tooBig = input.data.length > check.value;
        const tooSmall = input.data.length < check.value;
        if (tooBig || tooSmall) {
          ctx = this._getOrReturnCtx(input, ctx);
          if (tooBig) {
            addIssueToContext(ctx, {
              code: ZodIssueCode.too_big,
              maximum: check.value,
              type: "string",
              inclusive: true,
              exact: true,
              message: check.message
            });
          } else if (tooSmall) {
            addIssueToContext(ctx, {
              code: ZodIssueCode.too_small,
              minimum: check.value,
              type: "string",
              inclusive: true,
              exact: true,
              message: check.message
            });
          }
          status.dirty();
        }
      } else if (check.kind === "email") {
        if (!emailRegex.test(input.data)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            validation: "email",
            code: ZodIssueCode.invalid_string,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "emoji") {
        if (!emojiRegex) {
          emojiRegex = new RegExp(_emojiRegex, "u");
        }
        if (!emojiRegex.test(input.data)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            validation: "emoji",
            code: ZodIssueCode.invalid_string,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "uuid") {
        if (!uuidRegex.test(input.data)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            validation: "uuid",
            code: ZodIssueCode.invalid_string,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "nanoid") {
        if (!nanoidRegex.test(input.data)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            validation: "nanoid",
            code: ZodIssueCode.invalid_string,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "cuid") {
        if (!cuidRegex.test(input.data)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            validation: "cuid",
            code: ZodIssueCode.invalid_string,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "cuid2") {
        if (!cuid2Regex.test(input.data)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            validation: "cuid2",
            code: ZodIssueCode.invalid_string,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "ulid") {
        if (!ulidRegex.test(input.data)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            validation: "ulid",
            code: ZodIssueCode.invalid_string,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "url") {
        try {
          new URL(input.data);
        } catch {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            validation: "url",
            code: ZodIssueCode.invalid_string,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "regex") {
        check.regex.lastIndex = 0;
        const testResult = check.regex.test(input.data);
        if (!testResult) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            validation: "regex",
            code: ZodIssueCode.invalid_string,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "trim") {
        input.data = input.data.trim();
      } else if (check.kind === "includes") {
        if (!input.data.includes(check.value, check.position)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            code: ZodIssueCode.invalid_string,
            validation: { includes: check.value, position: check.position },
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "toLowerCase") {
        input.data = input.data.toLowerCase();
      } else if (check.kind === "toUpperCase") {
        input.data = input.data.toUpperCase();
      } else if (check.kind === "startsWith") {
        if (!input.data.startsWith(check.value)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            code: ZodIssueCode.invalid_string,
            validation: { startsWith: check.value },
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "endsWith") {
        if (!input.data.endsWith(check.value)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            code: ZodIssueCode.invalid_string,
            validation: { endsWith: check.value },
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "datetime") {
        const regex = datetimeRegex(check);
        if (!regex.test(input.data)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            code: ZodIssueCode.invalid_string,
            validation: "datetime",
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "date") {
        const regex = dateRegex;
        if (!regex.test(input.data)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            code: ZodIssueCode.invalid_string,
            validation: "date",
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "time") {
        const regex = timeRegex(check);
        if (!regex.test(input.data)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            code: ZodIssueCode.invalid_string,
            validation: "time",
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "duration") {
        if (!durationRegex.test(input.data)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            validation: "duration",
            code: ZodIssueCode.invalid_string,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "ip") {
        if (!isValidIP(input.data, check.version)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            validation: "ip",
            code: ZodIssueCode.invalid_string,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "jwt") {
        if (!isValidJWT(input.data, check.alg)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            validation: "jwt",
            code: ZodIssueCode.invalid_string,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "cidr") {
        if (!isValidCidr(input.data, check.version)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            validation: "cidr",
            code: ZodIssueCode.invalid_string,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "base64") {
        if (!base64Regex.test(input.data)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            validation: "base64",
            code: ZodIssueCode.invalid_string,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "base64url") {
        if (!base64urlRegex.test(input.data)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            validation: "base64url",
            code: ZodIssueCode.invalid_string,
            message: check.message
          });
          status.dirty();
        }
      } else {
        util.assertNever(check);
      }
    }
    return { status: status.value, value: input.data };
  }
  _regex(regex, validation, message) {
    return this.refinement((data) => regex.test(data), {
      validation,
      code: ZodIssueCode.invalid_string,
      ...errorUtil.errToObj(message)
    });
  }
  _addCheck(check) {
    return new _ZodString({
      ...this._def,
      checks: [...this._def.checks, check]
    });
  }
  email(message) {
    return this._addCheck({ kind: "email", ...errorUtil.errToObj(message) });
  }
  url(message) {
    return this._addCheck({ kind: "url", ...errorUtil.errToObj(message) });
  }
  emoji(message) {
    return this._addCheck({ kind: "emoji", ...errorUtil.errToObj(message) });
  }
  uuid(message) {
    return this._addCheck({ kind: "uuid", ...errorUtil.errToObj(message) });
  }
  nanoid(message) {
    return this._addCheck({ kind: "nanoid", ...errorUtil.errToObj(message) });
  }
  cuid(message) {
    return this._addCheck({ kind: "cuid", ...errorUtil.errToObj(message) });
  }
  cuid2(message) {
    return this._addCheck({ kind: "cuid2", ...errorUtil.errToObj(message) });
  }
  ulid(message) {
    return this._addCheck({ kind: "ulid", ...errorUtil.errToObj(message) });
  }
  base64(message) {
    return this._addCheck({ kind: "base64", ...errorUtil.errToObj(message) });
  }
  base64url(message) {
    return this._addCheck({
      kind: "base64url",
      ...errorUtil.errToObj(message)
    });
  }
  jwt(options) {
    return this._addCheck({ kind: "jwt", ...errorUtil.errToObj(options) });
  }
  ip(options) {
    return this._addCheck({ kind: "ip", ...errorUtil.errToObj(options) });
  }
  cidr(options) {
    return this._addCheck({ kind: "cidr", ...errorUtil.errToObj(options) });
  }
  datetime(options) {
    if (typeof options === "string") {
      return this._addCheck({
        kind: "datetime",
        precision: null,
        offset: false,
        local: false,
        message: options
      });
    }
    return this._addCheck({
      kind: "datetime",
      precision: typeof options?.precision === "undefined" ? null : options?.precision,
      offset: options?.offset ?? false,
      local: options?.local ?? false,
      ...errorUtil.errToObj(options?.message)
    });
  }
  date(message) {
    return this._addCheck({ kind: "date", message });
  }
  time(options) {
    if (typeof options === "string") {
      return this._addCheck({
        kind: "time",
        precision: null,
        message: options
      });
    }
    return this._addCheck({
      kind: "time",
      precision: typeof options?.precision === "undefined" ? null : options?.precision,
      ...errorUtil.errToObj(options?.message)
    });
  }
  duration(message) {
    return this._addCheck({ kind: "duration", ...errorUtil.errToObj(message) });
  }
  regex(regex, message) {
    return this._addCheck({
      kind: "regex",
      regex,
      ...errorUtil.errToObj(message)
    });
  }
  includes(value, options) {
    return this._addCheck({
      kind: "includes",
      value,
      position: options?.position,
      ...errorUtil.errToObj(options?.message)
    });
  }
  startsWith(value, message) {
    return this._addCheck({
      kind: "startsWith",
      value,
      ...errorUtil.errToObj(message)
    });
  }
  endsWith(value, message) {
    return this._addCheck({
      kind: "endsWith",
      value,
      ...errorUtil.errToObj(message)
    });
  }
  min(minLength, message) {
    return this._addCheck({
      kind: "min",
      value: minLength,
      ...errorUtil.errToObj(message)
    });
  }
  max(maxLength, message) {
    return this._addCheck({
      kind: "max",
      value: maxLength,
      ...errorUtil.errToObj(message)
    });
  }
  length(len, message) {
    return this._addCheck({
      kind: "length",
      value: len,
      ...errorUtil.errToObj(message)
    });
  }
  /**
   * Equivalent to `.min(1)`
   */
  nonempty(message) {
    return this.min(1, errorUtil.errToObj(message));
  }
  trim() {
    return new _ZodString({
      ...this._def,
      checks: [...this._def.checks, { kind: "trim" }]
    });
  }
  toLowerCase() {
    return new _ZodString({
      ...this._def,
      checks: [...this._def.checks, { kind: "toLowerCase" }]
    });
  }
  toUpperCase() {
    return new _ZodString({
      ...this._def,
      checks: [...this._def.checks, { kind: "toUpperCase" }]
    });
  }
  get isDatetime() {
    return !!this._def.checks.find((ch) => ch.kind === "datetime");
  }
  get isDate() {
    return !!this._def.checks.find((ch) => ch.kind === "date");
  }
  get isTime() {
    return !!this._def.checks.find((ch) => ch.kind === "time");
  }
  get isDuration() {
    return !!this._def.checks.find((ch) => ch.kind === "duration");
  }
  get isEmail() {
    return !!this._def.checks.find((ch) => ch.kind === "email");
  }
  get isURL() {
    return !!this._def.checks.find((ch) => ch.kind === "url");
  }
  get isEmoji() {
    return !!this._def.checks.find((ch) => ch.kind === "emoji");
  }
  get isUUID() {
    return !!this._def.checks.find((ch) => ch.kind === "uuid");
  }
  get isNANOID() {
    return !!this._def.checks.find((ch) => ch.kind === "nanoid");
  }
  get isCUID() {
    return !!this._def.checks.find((ch) => ch.kind === "cuid");
  }
  get isCUID2() {
    return !!this._def.checks.find((ch) => ch.kind === "cuid2");
  }
  get isULID() {
    return !!this._def.checks.find((ch) => ch.kind === "ulid");
  }
  get isIP() {
    return !!this._def.checks.find((ch) => ch.kind === "ip");
  }
  get isCIDR() {
    return !!this._def.checks.find((ch) => ch.kind === "cidr");
  }
  get isBase64() {
    return !!this._def.checks.find((ch) => ch.kind === "base64");
  }
  get isBase64url() {
    return !!this._def.checks.find((ch) => ch.kind === "base64url");
  }
  get minLength() {
    let min = null;
    for (const ch of this._def.checks) {
      if (ch.kind === "min") {
        if (min === null || ch.value > min)
          min = ch.value;
      }
    }
    return min;
  }
  get maxLength() {
    let max = null;
    for (const ch of this._def.checks) {
      if (ch.kind === "max") {
        if (max === null || ch.value < max)
          max = ch.value;
      }
    }
    return max;
  }
};
ZodString.create = (params) => {
  return new ZodString({
    checks: [],
    typeName: ZodFirstPartyTypeKind.ZodString,
    coerce: params?.coerce ?? false,
    ...processCreateParams(params)
  });
};
function floatSafeRemainder(val, step) {
  const valDecCount = (val.toString().split(".")[1] || "").length;
  const stepDecCount = (step.toString().split(".")[1] || "").length;
  const decCount = valDecCount > stepDecCount ? valDecCount : stepDecCount;
  const valInt = Number.parseInt(val.toFixed(decCount).replace(".", ""));
  const stepInt = Number.parseInt(step.toFixed(decCount).replace(".", ""));
  return valInt % stepInt / 10 ** decCount;
}
var ZodNumber = class _ZodNumber extends ZodType {
  constructor() {
    super(...arguments);
    this.min = this.gte;
    this.max = this.lte;
    this.step = this.multipleOf;
  }
  _parse(input) {
    if (this._def.coerce) {
      input.data = Number(input.data);
    }
    const parsedType = this._getType(input);
    if (parsedType !== ZodParsedType.number) {
      const ctx2 = this._getOrReturnCtx(input);
      addIssueToContext(ctx2, {
        code: ZodIssueCode.invalid_type,
        expected: ZodParsedType.number,
        received: ctx2.parsedType
      });
      return INVALID;
    }
    let ctx = void 0;
    const status = new ParseStatus();
    for (const check of this._def.checks) {
      if (check.kind === "int") {
        if (!util.isInteger(input.data)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            code: ZodIssueCode.invalid_type,
            expected: "integer",
            received: "float",
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "min") {
        const tooSmall = check.inclusive ? input.data < check.value : input.data <= check.value;
        if (tooSmall) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            code: ZodIssueCode.too_small,
            minimum: check.value,
            type: "number",
            inclusive: check.inclusive,
            exact: false,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "max") {
        const tooBig = check.inclusive ? input.data > check.value : input.data >= check.value;
        if (tooBig) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            code: ZodIssueCode.too_big,
            maximum: check.value,
            type: "number",
            inclusive: check.inclusive,
            exact: false,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "multipleOf") {
        if (floatSafeRemainder(input.data, check.value) !== 0) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            code: ZodIssueCode.not_multiple_of,
            multipleOf: check.value,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "finite") {
        if (!Number.isFinite(input.data)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            code: ZodIssueCode.not_finite,
            message: check.message
          });
          status.dirty();
        }
      } else {
        util.assertNever(check);
      }
    }
    return { status: status.value, value: input.data };
  }
  gte(value, message) {
    return this.setLimit("min", value, true, errorUtil.toString(message));
  }
  gt(value, message) {
    return this.setLimit("min", value, false, errorUtil.toString(message));
  }
  lte(value, message) {
    return this.setLimit("max", value, true, errorUtil.toString(message));
  }
  lt(value, message) {
    return this.setLimit("max", value, false, errorUtil.toString(message));
  }
  setLimit(kind, value, inclusive, message) {
    return new _ZodNumber({
      ...this._def,
      checks: [
        ...this._def.checks,
        {
          kind,
          value,
          inclusive,
          message: errorUtil.toString(message)
        }
      ]
    });
  }
  _addCheck(check) {
    return new _ZodNumber({
      ...this._def,
      checks: [...this._def.checks, check]
    });
  }
  int(message) {
    return this._addCheck({
      kind: "int",
      message: errorUtil.toString(message)
    });
  }
  positive(message) {
    return this._addCheck({
      kind: "min",
      value: 0,
      inclusive: false,
      message: errorUtil.toString(message)
    });
  }
  negative(message) {
    return this._addCheck({
      kind: "max",
      value: 0,
      inclusive: false,
      message: errorUtil.toString(message)
    });
  }
  nonpositive(message) {
    return this._addCheck({
      kind: "max",
      value: 0,
      inclusive: true,
      message: errorUtil.toString(message)
    });
  }
  nonnegative(message) {
    return this._addCheck({
      kind: "min",
      value: 0,
      inclusive: true,
      message: errorUtil.toString(message)
    });
  }
  multipleOf(value, message) {
    return this._addCheck({
      kind: "multipleOf",
      value,
      message: errorUtil.toString(message)
    });
  }
  finite(message) {
    return this._addCheck({
      kind: "finite",
      message: errorUtil.toString(message)
    });
  }
  safe(message) {
    return this._addCheck({
      kind: "min",
      inclusive: true,
      value: Number.MIN_SAFE_INTEGER,
      message: errorUtil.toString(message)
    })._addCheck({
      kind: "max",
      inclusive: true,
      value: Number.MAX_SAFE_INTEGER,
      message: errorUtil.toString(message)
    });
  }
  get minValue() {
    let min = null;
    for (const ch of this._def.checks) {
      if (ch.kind === "min") {
        if (min === null || ch.value > min)
          min = ch.value;
      }
    }
    return min;
  }
  get maxValue() {
    let max = null;
    for (const ch of this._def.checks) {
      if (ch.kind === "max") {
        if (max === null || ch.value < max)
          max = ch.value;
      }
    }
    return max;
  }
  get isInt() {
    return !!this._def.checks.find((ch) => ch.kind === "int" || ch.kind === "multipleOf" && util.isInteger(ch.value));
  }
  get isFinite() {
    let max = null;
    let min = null;
    for (const ch of this._def.checks) {
      if (ch.kind === "finite" || ch.kind === "int" || ch.kind === "multipleOf") {
        return true;
      } else if (ch.kind === "min") {
        if (min === null || ch.value > min)
          min = ch.value;
      } else if (ch.kind === "max") {
        if (max === null || ch.value < max)
          max = ch.value;
      }
    }
    return Number.isFinite(min) && Number.isFinite(max);
  }
};
ZodNumber.create = (params) => {
  return new ZodNumber({
    checks: [],
    typeName: ZodFirstPartyTypeKind.ZodNumber,
    coerce: params?.coerce || false,
    ...processCreateParams(params)
  });
};
var ZodBigInt = class _ZodBigInt extends ZodType {
  constructor() {
    super(...arguments);
    this.min = this.gte;
    this.max = this.lte;
  }
  _parse(input) {
    if (this._def.coerce) {
      try {
        input.data = BigInt(input.data);
      } catch {
        return this._getInvalidInput(input);
      }
    }
    const parsedType = this._getType(input);
    if (parsedType !== ZodParsedType.bigint) {
      return this._getInvalidInput(input);
    }
    let ctx = void 0;
    const status = new ParseStatus();
    for (const check of this._def.checks) {
      if (check.kind === "min") {
        const tooSmall = check.inclusive ? input.data < check.value : input.data <= check.value;
        if (tooSmall) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            code: ZodIssueCode.too_small,
            type: "bigint",
            minimum: check.value,
            inclusive: check.inclusive,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "max") {
        const tooBig = check.inclusive ? input.data > check.value : input.data >= check.value;
        if (tooBig) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            code: ZodIssueCode.too_big,
            type: "bigint",
            maximum: check.value,
            inclusive: check.inclusive,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "multipleOf") {
        if (input.data % check.value !== BigInt(0)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            code: ZodIssueCode.not_multiple_of,
            multipleOf: check.value,
            message: check.message
          });
          status.dirty();
        }
      } else {
        util.assertNever(check);
      }
    }
    return { status: status.value, value: input.data };
  }
  _getInvalidInput(input) {
    const ctx = this._getOrReturnCtx(input);
    addIssueToContext(ctx, {
      code: ZodIssueCode.invalid_type,
      expected: ZodParsedType.bigint,
      received: ctx.parsedType
    });
    return INVALID;
  }
  gte(value, message) {
    return this.setLimit("min", value, true, errorUtil.toString(message));
  }
  gt(value, message) {
    return this.setLimit("min", value, false, errorUtil.toString(message));
  }
  lte(value, message) {
    return this.setLimit("max", value, true, errorUtil.toString(message));
  }
  lt(value, message) {
    return this.setLimit("max", value, false, errorUtil.toString(message));
  }
  setLimit(kind, value, inclusive, message) {
    return new _ZodBigInt({
      ...this._def,
      checks: [
        ...this._def.checks,
        {
          kind,
          value,
          inclusive,
          message: errorUtil.toString(message)
        }
      ]
    });
  }
  _addCheck(check) {
    return new _ZodBigInt({
      ...this._def,
      checks: [...this._def.checks, check]
    });
  }
  positive(message) {
    return this._addCheck({
      kind: "min",
      value: BigInt(0),
      inclusive: false,
      message: errorUtil.toString(message)
    });
  }
  negative(message) {
    return this._addCheck({
      kind: "max",
      value: BigInt(0),
      inclusive: false,
      message: errorUtil.toString(message)
    });
  }
  nonpositive(message) {
    return this._addCheck({
      kind: "max",
      value: BigInt(0),
      inclusive: true,
      message: errorUtil.toString(message)
    });
  }
  nonnegative(message) {
    return this._addCheck({
      kind: "min",
      value: BigInt(0),
      inclusive: true,
      message: errorUtil.toString(message)
    });
  }
  multipleOf(value, message) {
    return this._addCheck({
      kind: "multipleOf",
      value,
      message: errorUtil.toString(message)
    });
  }
  get minValue() {
    let min = null;
    for (const ch of this._def.checks) {
      if (ch.kind === "min") {
        if (min === null || ch.value > min)
          min = ch.value;
      }
    }
    return min;
  }
  get maxValue() {
    let max = null;
    for (const ch of this._def.checks) {
      if (ch.kind === "max") {
        if (max === null || ch.value < max)
          max = ch.value;
      }
    }
    return max;
  }
};
ZodBigInt.create = (params) => {
  return new ZodBigInt({
    checks: [],
    typeName: ZodFirstPartyTypeKind.ZodBigInt,
    coerce: params?.coerce ?? false,
    ...processCreateParams(params)
  });
};
var ZodBoolean = class extends ZodType {
  _parse(input) {
    if (this._def.coerce) {
      input.data = Boolean(input.data);
    }
    const parsedType = this._getType(input);
    if (parsedType !== ZodParsedType.boolean) {
      const ctx = this._getOrReturnCtx(input);
      addIssueToContext(ctx, {
        code: ZodIssueCode.invalid_type,
        expected: ZodParsedType.boolean,
        received: ctx.parsedType
      });
      return INVALID;
    }
    return OK(input.data);
  }
};
ZodBoolean.create = (params) => {
  return new ZodBoolean({
    typeName: ZodFirstPartyTypeKind.ZodBoolean,
    coerce: params?.coerce || false,
    ...processCreateParams(params)
  });
};
var ZodDate = class _ZodDate extends ZodType {
  _parse(input) {
    if (this._def.coerce) {
      input.data = new Date(input.data);
    }
    const parsedType = this._getType(input);
    if (parsedType !== ZodParsedType.date) {
      const ctx2 = this._getOrReturnCtx(input);
      addIssueToContext(ctx2, {
        code: ZodIssueCode.invalid_type,
        expected: ZodParsedType.date,
        received: ctx2.parsedType
      });
      return INVALID;
    }
    if (Number.isNaN(input.data.getTime())) {
      const ctx2 = this._getOrReturnCtx(input);
      addIssueToContext(ctx2, {
        code: ZodIssueCode.invalid_date
      });
      return INVALID;
    }
    const status = new ParseStatus();
    let ctx = void 0;
    for (const check of this._def.checks) {
      if (check.kind === "min") {
        if (input.data.getTime() < check.value) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            code: ZodIssueCode.too_small,
            message: check.message,
            inclusive: true,
            exact: false,
            minimum: check.value,
            type: "date"
          });
          status.dirty();
        }
      } else if (check.kind === "max") {
        if (input.data.getTime() > check.value) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            code: ZodIssueCode.too_big,
            message: check.message,
            inclusive: true,
            exact: false,
            maximum: check.value,
            type: "date"
          });
          status.dirty();
        }
      } else {
        util.assertNever(check);
      }
    }
    return {
      status: status.value,
      value: new Date(input.data.getTime())
    };
  }
  _addCheck(check) {
    return new _ZodDate({
      ...this._def,
      checks: [...this._def.checks, check]
    });
  }
  min(minDate, message) {
    return this._addCheck({
      kind: "min",
      value: minDate.getTime(),
      message: errorUtil.toString(message)
    });
  }
  max(maxDate, message) {
    return this._addCheck({
      kind: "max",
      value: maxDate.getTime(),
      message: errorUtil.toString(message)
    });
  }
  get minDate() {
    let min = null;
    for (const ch of this._def.checks) {
      if (ch.kind === "min") {
        if (min === null || ch.value > min)
          min = ch.value;
      }
    }
    return min != null ? new Date(min) : null;
  }
  get maxDate() {
    let max = null;
    for (const ch of this._def.checks) {
      if (ch.kind === "max") {
        if (max === null || ch.value < max)
          max = ch.value;
      }
    }
    return max != null ? new Date(max) : null;
  }
};
ZodDate.create = (params) => {
  return new ZodDate({
    checks: [],
    coerce: params?.coerce || false,
    typeName: ZodFirstPartyTypeKind.ZodDate,
    ...processCreateParams(params)
  });
};
var ZodSymbol = class extends ZodType {
  _parse(input) {
    const parsedType = this._getType(input);
    if (parsedType !== ZodParsedType.symbol) {
      const ctx = this._getOrReturnCtx(input);
      addIssueToContext(ctx, {
        code: ZodIssueCode.invalid_type,
        expected: ZodParsedType.symbol,
        received: ctx.parsedType
      });
      return INVALID;
    }
    return OK(input.data);
  }
};
ZodSymbol.create = (params) => {
  return new ZodSymbol({
    typeName: ZodFirstPartyTypeKind.ZodSymbol,
    ...processCreateParams(params)
  });
};
var ZodUndefined = class extends ZodType {
  _parse(input) {
    const parsedType = this._getType(input);
    if (parsedType !== ZodParsedType.undefined) {
      const ctx = this._getOrReturnCtx(input);
      addIssueToContext(ctx, {
        code: ZodIssueCode.invalid_type,
        expected: ZodParsedType.undefined,
        received: ctx.parsedType
      });
      return INVALID;
    }
    return OK(input.data);
  }
};
ZodUndefined.create = (params) => {
  return new ZodUndefined({
    typeName: ZodFirstPartyTypeKind.ZodUndefined,
    ...processCreateParams(params)
  });
};
var ZodNull = class extends ZodType {
  _parse(input) {
    const parsedType = this._getType(input);
    if (parsedType !== ZodParsedType.null) {
      const ctx = this._getOrReturnCtx(input);
      addIssueToContext(ctx, {
        code: ZodIssueCode.invalid_type,
        expected: ZodParsedType.null,
        received: ctx.parsedType
      });
      return INVALID;
    }
    return OK(input.data);
  }
};
ZodNull.create = (params) => {
  return new ZodNull({
    typeName: ZodFirstPartyTypeKind.ZodNull,
    ...processCreateParams(params)
  });
};
var ZodAny = class extends ZodType {
  constructor() {
    super(...arguments);
    this._any = true;
  }
  _parse(input) {
    return OK(input.data);
  }
};
ZodAny.create = (params) => {
  return new ZodAny({
    typeName: ZodFirstPartyTypeKind.ZodAny,
    ...processCreateParams(params)
  });
};
var ZodUnknown = class extends ZodType {
  constructor() {
    super(...arguments);
    this._unknown = true;
  }
  _parse(input) {
    return OK(input.data);
  }
};
ZodUnknown.create = (params) => {
  return new ZodUnknown({
    typeName: ZodFirstPartyTypeKind.ZodUnknown,
    ...processCreateParams(params)
  });
};
var ZodNever = class extends ZodType {
  _parse(input) {
    const ctx = this._getOrReturnCtx(input);
    addIssueToContext(ctx, {
      code: ZodIssueCode.invalid_type,
      expected: ZodParsedType.never,
      received: ctx.parsedType
    });
    return INVALID;
  }
};
ZodNever.create = (params) => {
  return new ZodNever({
    typeName: ZodFirstPartyTypeKind.ZodNever,
    ...processCreateParams(params)
  });
};
var ZodVoid = class extends ZodType {
  _parse(input) {
    const parsedType = this._getType(input);
    if (parsedType !== ZodParsedType.undefined) {
      const ctx = this._getOrReturnCtx(input);
      addIssueToContext(ctx, {
        code: ZodIssueCode.invalid_type,
        expected: ZodParsedType.void,
        received: ctx.parsedType
      });
      return INVALID;
    }
    return OK(input.data);
  }
};
ZodVoid.create = (params) => {
  return new ZodVoid({
    typeName: ZodFirstPartyTypeKind.ZodVoid,
    ...processCreateParams(params)
  });
};
var ZodArray = class _ZodArray extends ZodType {
  _parse(input) {
    const { ctx, status } = this._processInputParams(input);
    const def = this._def;
    if (ctx.parsedType !== ZodParsedType.array) {
      addIssueToContext(ctx, {
        code: ZodIssueCode.invalid_type,
        expected: ZodParsedType.array,
        received: ctx.parsedType
      });
      return INVALID;
    }
    if (def.exactLength !== null) {
      const tooBig = ctx.data.length > def.exactLength.value;
      const tooSmall = ctx.data.length < def.exactLength.value;
      if (tooBig || tooSmall) {
        addIssueToContext(ctx, {
          code: tooBig ? ZodIssueCode.too_big : ZodIssueCode.too_small,
          minimum: tooSmall ? def.exactLength.value : void 0,
          maximum: tooBig ? def.exactLength.value : void 0,
          type: "array",
          inclusive: true,
          exact: true,
          message: def.exactLength.message
        });
        status.dirty();
      }
    }
    if (def.minLength !== null) {
      if (ctx.data.length < def.minLength.value) {
        addIssueToContext(ctx, {
          code: ZodIssueCode.too_small,
          minimum: def.minLength.value,
          type: "array",
          inclusive: true,
          exact: false,
          message: def.minLength.message
        });
        status.dirty();
      }
    }
    if (def.maxLength !== null) {
      if (ctx.data.length > def.maxLength.value) {
        addIssueToContext(ctx, {
          code: ZodIssueCode.too_big,
          maximum: def.maxLength.value,
          type: "array",
          inclusive: true,
          exact: false,
          message: def.maxLength.message
        });
        status.dirty();
      }
    }
    if (ctx.common.async) {
      return Promise.all([...ctx.data].map((item, i) => {
        return def.type._parseAsync(new ParseInputLazyPath(ctx, item, ctx.path, i));
      })).then((result2) => {
        return ParseStatus.mergeArray(status, result2);
      });
    }
    const result = [...ctx.data].map((item, i) => {
      return def.type._parseSync(new ParseInputLazyPath(ctx, item, ctx.path, i));
    });
    return ParseStatus.mergeArray(status, result);
  }
  get element() {
    return this._def.type;
  }
  min(minLength, message) {
    return new _ZodArray({
      ...this._def,
      minLength: { value: minLength, message: errorUtil.toString(message) }
    });
  }
  max(maxLength, message) {
    return new _ZodArray({
      ...this._def,
      maxLength: { value: maxLength, message: errorUtil.toString(message) }
    });
  }
  length(len, message) {
    return new _ZodArray({
      ...this._def,
      exactLength: { value: len, message: errorUtil.toString(message) }
    });
  }
  nonempty(message) {
    return this.min(1, message);
  }
};
ZodArray.create = (schema, params) => {
  return new ZodArray({
    type: schema,
    minLength: null,
    maxLength: null,
    exactLength: null,
    typeName: ZodFirstPartyTypeKind.ZodArray,
    ...processCreateParams(params)
  });
};
function deepPartialify(schema) {
  if (schema instanceof ZodObject) {
    const newShape = {};
    for (const key in schema.shape) {
      const fieldSchema = schema.shape[key];
      newShape[key] = ZodOptional.create(deepPartialify(fieldSchema));
    }
    return new ZodObject({
      ...schema._def,
      shape: () => newShape
    });
  } else if (schema instanceof ZodArray) {
    return new ZodArray({
      ...schema._def,
      type: deepPartialify(schema.element)
    });
  } else if (schema instanceof ZodOptional) {
    return ZodOptional.create(deepPartialify(schema.unwrap()));
  } else if (schema instanceof ZodNullable) {
    return ZodNullable.create(deepPartialify(schema.unwrap()));
  } else if (schema instanceof ZodTuple) {
    return ZodTuple.create(schema.items.map((item) => deepPartialify(item)));
  } else {
    return schema;
  }
}
var ZodObject = class _ZodObject extends ZodType {
  constructor() {
    super(...arguments);
    this._cached = null;
    this.nonstrict = this.passthrough;
    this.augment = this.extend;
  }
  _getCached() {
    if (this._cached !== null)
      return this._cached;
    const shape = this._def.shape();
    const keys = util.objectKeys(shape);
    this._cached = { shape, keys };
    return this._cached;
  }
  _parse(input) {
    const parsedType = this._getType(input);
    if (parsedType !== ZodParsedType.object) {
      const ctx2 = this._getOrReturnCtx(input);
      addIssueToContext(ctx2, {
        code: ZodIssueCode.invalid_type,
        expected: ZodParsedType.object,
        received: ctx2.parsedType
      });
      return INVALID;
    }
    const { status, ctx } = this._processInputParams(input);
    const { shape, keys: shapeKeys } = this._getCached();
    const extraKeys = [];
    if (!(this._def.catchall instanceof ZodNever && this._def.unknownKeys === "strip")) {
      for (const key in ctx.data) {
        if (!shapeKeys.includes(key)) {
          extraKeys.push(key);
        }
      }
    }
    const pairs = [];
    for (const key of shapeKeys) {
      const keyValidator = shape[key];
      const value = ctx.data[key];
      pairs.push({
        key: { status: "valid", value: key },
        value: keyValidator._parse(new ParseInputLazyPath(ctx, value, ctx.path, key)),
        alwaysSet: key in ctx.data
      });
    }
    if (this._def.catchall instanceof ZodNever) {
      const unknownKeys = this._def.unknownKeys;
      if (unknownKeys === "passthrough") {
        for (const key of extraKeys) {
          pairs.push({
            key: { status: "valid", value: key },
            value: { status: "valid", value: ctx.data[key] }
          });
        }
      } else if (unknownKeys === "strict") {
        if (extraKeys.length > 0) {
          addIssueToContext(ctx, {
            code: ZodIssueCode.unrecognized_keys,
            keys: extraKeys
          });
          status.dirty();
        }
      } else if (unknownKeys === "strip") {
      } else {
        throw new Error(`Internal ZodObject error: invalid unknownKeys value.`);
      }
    } else {
      const catchall = this._def.catchall;
      for (const key of extraKeys) {
        const value = ctx.data[key];
        pairs.push({
          key: { status: "valid", value: key },
          value: catchall._parse(
            new ParseInputLazyPath(ctx, value, ctx.path, key)
            //, ctx.child(key), value, getParsedType(value)
          ),
          alwaysSet: key in ctx.data
        });
      }
    }
    if (ctx.common.async) {
      return Promise.resolve().then(async () => {
        const syncPairs = [];
        for (const pair of pairs) {
          const key = await pair.key;
          const value = await pair.value;
          syncPairs.push({
            key,
            value,
            alwaysSet: pair.alwaysSet
          });
        }
        return syncPairs;
      }).then((syncPairs) => {
        return ParseStatus.mergeObjectSync(status, syncPairs);
      });
    } else {
      return ParseStatus.mergeObjectSync(status, pairs);
    }
  }
  get shape() {
    return this._def.shape();
  }
  strict(message) {
    errorUtil.errToObj;
    return new _ZodObject({
      ...this._def,
      unknownKeys: "strict",
      ...message !== void 0 ? {
        errorMap: (issue, ctx) => {
          const defaultError = this._def.errorMap?.(issue, ctx).message ?? ctx.defaultError;
          if (issue.code === "unrecognized_keys")
            return {
              message: errorUtil.errToObj(message).message ?? defaultError
            };
          return {
            message: defaultError
          };
        }
      } : {}
    });
  }
  strip() {
    return new _ZodObject({
      ...this._def,
      unknownKeys: "strip"
    });
  }
  passthrough() {
    return new _ZodObject({
      ...this._def,
      unknownKeys: "passthrough"
    });
  }
  // const AugmentFactory =
  //   <Def extends ZodObjectDef>(def: Def) =>
  //   <Augmentation extends ZodRawShape>(
  //     augmentation: Augmentation
  //   ): ZodObject<
  //     extendShape<ReturnType<Def["shape"]>, Augmentation>,
  //     Def["unknownKeys"],
  //     Def["catchall"]
  //   > => {
  //     return new ZodObject({
  //       ...def,
  //       shape: () => ({
  //         ...def.shape(),
  //         ...augmentation,
  //       }),
  //     }) as any;
  //   };
  extend(augmentation) {
    return new _ZodObject({
      ...this._def,
      shape: () => ({
        ...this._def.shape(),
        ...augmentation
      })
    });
  }
  /**
   * Prior to zod@1.0.12 there was a bug in the
   * inferred type of merged objects. Please
   * upgrade if you are experiencing issues.
   */
  merge(merging) {
    const merged = new _ZodObject({
      unknownKeys: merging._def.unknownKeys,
      catchall: merging._def.catchall,
      shape: () => ({
        ...this._def.shape(),
        ...merging._def.shape()
      }),
      typeName: ZodFirstPartyTypeKind.ZodObject
    });
    return merged;
  }
  // merge<
  //   Incoming extends AnyZodObject,
  //   Augmentation extends Incoming["shape"],
  //   NewOutput extends {
  //     [k in keyof Augmentation | keyof Output]: k extends keyof Augmentation
  //       ? Augmentation[k]["_output"]
  //       : k extends keyof Output
  //       ? Output[k]
  //       : never;
  //   },
  //   NewInput extends {
  //     [k in keyof Augmentation | keyof Input]: k extends keyof Augmentation
  //       ? Augmentation[k]["_input"]
  //       : k extends keyof Input
  //       ? Input[k]
  //       : never;
  //   }
  // >(
  //   merging: Incoming
  // ): ZodObject<
  //   extendShape<T, ReturnType<Incoming["_def"]["shape"]>>,
  //   Incoming["_def"]["unknownKeys"],
  //   Incoming["_def"]["catchall"],
  //   NewOutput,
  //   NewInput
  // > {
  //   const merged: any = new ZodObject({
  //     unknownKeys: merging._def.unknownKeys,
  //     catchall: merging._def.catchall,
  //     shape: () =>
  //       objectUtil.mergeShapes(this._def.shape(), merging._def.shape()),
  //     typeName: ZodFirstPartyTypeKind.ZodObject,
  //   }) as any;
  //   return merged;
  // }
  setKey(key, schema) {
    return this.augment({ [key]: schema });
  }
  // merge<Incoming extends AnyZodObject>(
  //   merging: Incoming
  // ): //ZodObject<T & Incoming["_shape"], UnknownKeys, Catchall> = (merging) => {
  // ZodObject<
  //   extendShape<T, ReturnType<Incoming["_def"]["shape"]>>,
  //   Incoming["_def"]["unknownKeys"],
  //   Incoming["_def"]["catchall"]
  // > {
  //   // const mergedShape = objectUtil.mergeShapes(
  //   //   this._def.shape(),
  //   //   merging._def.shape()
  //   // );
  //   const merged: any = new ZodObject({
  //     unknownKeys: merging._def.unknownKeys,
  //     catchall: merging._def.catchall,
  //     shape: () =>
  //       objectUtil.mergeShapes(this._def.shape(), merging._def.shape()),
  //     typeName: ZodFirstPartyTypeKind.ZodObject,
  //   }) as any;
  //   return merged;
  // }
  catchall(index) {
    return new _ZodObject({
      ...this._def,
      catchall: index
    });
  }
  pick(mask) {
    const shape = {};
    for (const key of util.objectKeys(mask)) {
      if (mask[key] && this.shape[key]) {
        shape[key] = this.shape[key];
      }
    }
    return new _ZodObject({
      ...this._def,
      shape: () => shape
    });
  }
  omit(mask) {
    const shape = {};
    for (const key of util.objectKeys(this.shape)) {
      if (!mask[key]) {
        shape[key] = this.shape[key];
      }
    }
    return new _ZodObject({
      ...this._def,
      shape: () => shape
    });
  }
  /**
   * @deprecated
   */
  deepPartial() {
    return deepPartialify(this);
  }
  partial(mask) {
    const newShape = {};
    for (const key of util.objectKeys(this.shape)) {
      const fieldSchema = this.shape[key];
      if (mask && !mask[key]) {
        newShape[key] = fieldSchema;
      } else {
        newShape[key] = fieldSchema.optional();
      }
    }
    return new _ZodObject({
      ...this._def,
      shape: () => newShape
    });
  }
  required(mask) {
    const newShape = {};
    for (const key of util.objectKeys(this.shape)) {
      if (mask && !mask[key]) {
        newShape[key] = this.shape[key];
      } else {
        const fieldSchema = this.shape[key];
        let newField = fieldSchema;
        while (newField instanceof ZodOptional) {
          newField = newField._def.innerType;
        }
        newShape[key] = newField;
      }
    }
    return new _ZodObject({
      ...this._def,
      shape: () => newShape
    });
  }
  keyof() {
    return createZodEnum(util.objectKeys(this.shape));
  }
};
ZodObject.create = (shape, params) => {
  return new ZodObject({
    shape: () => shape,
    unknownKeys: "strip",
    catchall: ZodNever.create(),
    typeName: ZodFirstPartyTypeKind.ZodObject,
    ...processCreateParams(params)
  });
};
ZodObject.strictCreate = (shape, params) => {
  return new ZodObject({
    shape: () => shape,
    unknownKeys: "strict",
    catchall: ZodNever.create(),
    typeName: ZodFirstPartyTypeKind.ZodObject,
    ...processCreateParams(params)
  });
};
ZodObject.lazycreate = (shape, params) => {
  return new ZodObject({
    shape,
    unknownKeys: "strip",
    catchall: ZodNever.create(),
    typeName: ZodFirstPartyTypeKind.ZodObject,
    ...processCreateParams(params)
  });
};
var ZodUnion = class extends ZodType {
  _parse(input) {
    const { ctx } = this._processInputParams(input);
    const options = this._def.options;
    function handleResults(results) {
      for (const result of results) {
        if (result.result.status === "valid") {
          return result.result;
        }
      }
      for (const result of results) {
        if (result.result.status === "dirty") {
          ctx.common.issues.push(...result.ctx.common.issues);
          return result.result;
        }
      }
      const unionErrors = results.map((result) => new ZodError(result.ctx.common.issues));
      addIssueToContext(ctx, {
        code: ZodIssueCode.invalid_union,
        unionErrors
      });
      return INVALID;
    }
    if (ctx.common.async) {
      return Promise.all(options.map(async (option) => {
        const childCtx = {
          ...ctx,
          common: {
            ...ctx.common,
            issues: []
          },
          parent: null
        };
        return {
          result: await option._parseAsync({
            data: ctx.data,
            path: ctx.path,
            parent: childCtx
          }),
          ctx: childCtx
        };
      })).then(handleResults);
    } else {
      let dirty = void 0;
      const issues = [];
      for (const option of options) {
        const childCtx = {
          ...ctx,
          common: {
            ...ctx.common,
            issues: []
          },
          parent: null
        };
        const result = option._parseSync({
          data: ctx.data,
          path: ctx.path,
          parent: childCtx
        });
        if (result.status === "valid") {
          return result;
        } else if (result.status === "dirty" && !dirty) {
          dirty = { result, ctx: childCtx };
        }
        if (childCtx.common.issues.length) {
          issues.push(childCtx.common.issues);
        }
      }
      if (dirty) {
        ctx.common.issues.push(...dirty.ctx.common.issues);
        return dirty.result;
      }
      const unionErrors = issues.map((issues2) => new ZodError(issues2));
      addIssueToContext(ctx, {
        code: ZodIssueCode.invalid_union,
        unionErrors
      });
      return INVALID;
    }
  }
  get options() {
    return this._def.options;
  }
};
ZodUnion.create = (types, params) => {
  return new ZodUnion({
    options: types,
    typeName: ZodFirstPartyTypeKind.ZodUnion,
    ...processCreateParams(params)
  });
};
var getDiscriminator = (type) => {
  if (type instanceof ZodLazy) {
    return getDiscriminator(type.schema);
  } else if (type instanceof ZodEffects) {
    return getDiscriminator(type.innerType());
  } else if (type instanceof ZodLiteral) {
    return [type.value];
  } else if (type instanceof ZodEnum) {
    return type.options;
  } else if (type instanceof ZodNativeEnum) {
    return util.objectValues(type.enum);
  } else if (type instanceof ZodDefault) {
    return getDiscriminator(type._def.innerType);
  } else if (type instanceof ZodUndefined) {
    return [void 0];
  } else if (type instanceof ZodNull) {
    return [null];
  } else if (type instanceof ZodOptional) {
    return [void 0, ...getDiscriminator(type.unwrap())];
  } else if (type instanceof ZodNullable) {
    return [null, ...getDiscriminator(type.unwrap())];
  } else if (type instanceof ZodBranded) {
    return getDiscriminator(type.unwrap());
  } else if (type instanceof ZodReadonly) {
    return getDiscriminator(type.unwrap());
  } else if (type instanceof ZodCatch) {
    return getDiscriminator(type._def.innerType);
  } else {
    return [];
  }
};
var ZodDiscriminatedUnion = class _ZodDiscriminatedUnion extends ZodType {
  _parse(input) {
    const { ctx } = this._processInputParams(input);
    if (ctx.parsedType !== ZodParsedType.object) {
      addIssueToContext(ctx, {
        code: ZodIssueCode.invalid_type,
        expected: ZodParsedType.object,
        received: ctx.parsedType
      });
      return INVALID;
    }
    const discriminator = this.discriminator;
    const discriminatorValue = ctx.data[discriminator];
    const option = this.optionsMap.get(discriminatorValue);
    if (!option) {
      addIssueToContext(ctx, {
        code: ZodIssueCode.invalid_union_discriminator,
        options: Array.from(this.optionsMap.keys()),
        path: [discriminator]
      });
      return INVALID;
    }
    if (ctx.common.async) {
      return option._parseAsync({
        data: ctx.data,
        path: ctx.path,
        parent: ctx
      });
    } else {
      return option._parseSync({
        data: ctx.data,
        path: ctx.path,
        parent: ctx
      });
    }
  }
  get discriminator() {
    return this._def.discriminator;
  }
  get options() {
    return this._def.options;
  }
  get optionsMap() {
    return this._def.optionsMap;
  }
  /**
   * The constructor of the discriminated union schema. Its behaviour is very similar to that of the normal z.union() constructor.
   * However, it only allows a union of objects, all of which need to share a discriminator property. This property must
   * have a different value for each object in the union.
   * @param discriminator the name of the discriminator property
   * @param types an array of object schemas
   * @param params
   */
  static create(discriminator, options, params) {
    const optionsMap = /* @__PURE__ */ new Map();
    for (const type of options) {
      const discriminatorValues = getDiscriminator(type.shape[discriminator]);
      if (!discriminatorValues.length) {
        throw new Error(`A discriminator value for key \`${discriminator}\` could not be extracted from all schema options`);
      }
      for (const value of discriminatorValues) {
        if (optionsMap.has(value)) {
          throw new Error(`Discriminator property ${String(discriminator)} has duplicate value ${String(value)}`);
        }
        optionsMap.set(value, type);
      }
    }
    return new _ZodDiscriminatedUnion({
      typeName: ZodFirstPartyTypeKind.ZodDiscriminatedUnion,
      discriminator,
      options,
      optionsMap,
      ...processCreateParams(params)
    });
  }
};
function mergeValues(a, b) {
  const aType = getParsedType(a);
  const bType = getParsedType(b);
  if (a === b) {
    return { valid: true, data: a };
  } else if (aType === ZodParsedType.object && bType === ZodParsedType.object) {
    const bKeys = util.objectKeys(b);
    const sharedKeys = util.objectKeys(a).filter((key) => bKeys.indexOf(key) !== -1);
    const newObj = { ...a, ...b };
    for (const key of sharedKeys) {
      const sharedValue = mergeValues(a[key], b[key]);
      if (!sharedValue.valid) {
        return { valid: false };
      }
      newObj[key] = sharedValue.data;
    }
    return { valid: true, data: newObj };
  } else if (aType === ZodParsedType.array && bType === ZodParsedType.array) {
    if (a.length !== b.length) {
      return { valid: false };
    }
    const newArray = [];
    for (let index = 0; index < a.length; index++) {
      const itemA = a[index];
      const itemB = b[index];
      const sharedValue = mergeValues(itemA, itemB);
      if (!sharedValue.valid) {
        return { valid: false };
      }
      newArray.push(sharedValue.data);
    }
    return { valid: true, data: newArray };
  } else if (aType === ZodParsedType.date && bType === ZodParsedType.date && +a === +b) {
    return { valid: true, data: a };
  } else {
    return { valid: false };
  }
}
var ZodIntersection = class extends ZodType {
  _parse(input) {
    const { status, ctx } = this._processInputParams(input);
    const handleParsed = (parsedLeft, parsedRight) => {
      if (isAborted(parsedLeft) || isAborted(parsedRight)) {
        return INVALID;
      }
      const merged = mergeValues(parsedLeft.value, parsedRight.value);
      if (!merged.valid) {
        addIssueToContext(ctx, {
          code: ZodIssueCode.invalid_intersection_types
        });
        return INVALID;
      }
      if (isDirty(parsedLeft) || isDirty(parsedRight)) {
        status.dirty();
      }
      return { status: status.value, value: merged.data };
    };
    if (ctx.common.async) {
      return Promise.all([
        this._def.left._parseAsync({
          data: ctx.data,
          path: ctx.path,
          parent: ctx
        }),
        this._def.right._parseAsync({
          data: ctx.data,
          path: ctx.path,
          parent: ctx
        })
      ]).then(([left, right]) => handleParsed(left, right));
    } else {
      return handleParsed(this._def.left._parseSync({
        data: ctx.data,
        path: ctx.path,
        parent: ctx
      }), this._def.right._parseSync({
        data: ctx.data,
        path: ctx.path,
        parent: ctx
      }));
    }
  }
};
ZodIntersection.create = (left, right, params) => {
  return new ZodIntersection({
    left,
    right,
    typeName: ZodFirstPartyTypeKind.ZodIntersection,
    ...processCreateParams(params)
  });
};
var ZodTuple = class _ZodTuple extends ZodType {
  _parse(input) {
    const { status, ctx } = this._processInputParams(input);
    if (ctx.parsedType !== ZodParsedType.array) {
      addIssueToContext(ctx, {
        code: ZodIssueCode.invalid_type,
        expected: ZodParsedType.array,
        received: ctx.parsedType
      });
      return INVALID;
    }
    if (ctx.data.length < this._def.items.length) {
      addIssueToContext(ctx, {
        code: ZodIssueCode.too_small,
        minimum: this._def.items.length,
        inclusive: true,
        exact: false,
        type: "array"
      });
      return INVALID;
    }
    const rest = this._def.rest;
    if (!rest && ctx.data.length > this._def.items.length) {
      addIssueToContext(ctx, {
        code: ZodIssueCode.too_big,
        maximum: this._def.items.length,
        inclusive: true,
        exact: false,
        type: "array"
      });
      status.dirty();
    }
    const items = [...ctx.data].map((item, itemIndex) => {
      const schema = this._def.items[itemIndex] || this._def.rest;
      if (!schema)
        return null;
      return schema._parse(new ParseInputLazyPath(ctx, item, ctx.path, itemIndex));
    }).filter((x) => !!x);
    if (ctx.common.async) {
      return Promise.all(items).then((results) => {
        return ParseStatus.mergeArray(status, results);
      });
    } else {
      return ParseStatus.mergeArray(status, items);
    }
  }
  get items() {
    return this._def.items;
  }
  rest(rest) {
    return new _ZodTuple({
      ...this._def,
      rest
    });
  }
};
ZodTuple.create = (schemas, params) => {
  if (!Array.isArray(schemas)) {
    throw new Error("You must pass an array of schemas to z.tuple([ ... ])");
  }
  return new ZodTuple({
    items: schemas,
    typeName: ZodFirstPartyTypeKind.ZodTuple,
    rest: null,
    ...processCreateParams(params)
  });
};
var ZodRecord = class _ZodRecord extends ZodType {
  get keySchema() {
    return this._def.keyType;
  }
  get valueSchema() {
    return this._def.valueType;
  }
  _parse(input) {
    const { status, ctx } = this._processInputParams(input);
    if (ctx.parsedType !== ZodParsedType.object) {
      addIssueToContext(ctx, {
        code: ZodIssueCode.invalid_type,
        expected: ZodParsedType.object,
        received: ctx.parsedType
      });
      return INVALID;
    }
    const pairs = [];
    const keyType = this._def.keyType;
    const valueType = this._def.valueType;
    for (const key in ctx.data) {
      pairs.push({
        key: keyType._parse(new ParseInputLazyPath(ctx, key, ctx.path, key)),
        value: valueType._parse(new ParseInputLazyPath(ctx, ctx.data[key], ctx.path, key)),
        alwaysSet: key in ctx.data
      });
    }
    if (ctx.common.async) {
      return ParseStatus.mergeObjectAsync(status, pairs);
    } else {
      return ParseStatus.mergeObjectSync(status, pairs);
    }
  }
  get element() {
    return this._def.valueType;
  }
  static create(first, second, third) {
    if (second instanceof ZodType) {
      return new _ZodRecord({
        keyType: first,
        valueType: second,
        typeName: ZodFirstPartyTypeKind.ZodRecord,
        ...processCreateParams(third)
      });
    }
    return new _ZodRecord({
      keyType: ZodString.create(),
      valueType: first,
      typeName: ZodFirstPartyTypeKind.ZodRecord,
      ...processCreateParams(second)
    });
  }
};
var ZodMap = class extends ZodType {
  get keySchema() {
    return this._def.keyType;
  }
  get valueSchema() {
    return this._def.valueType;
  }
  _parse(input) {
    const { status, ctx } = this._processInputParams(input);
    if (ctx.parsedType !== ZodParsedType.map) {
      addIssueToContext(ctx, {
        code: ZodIssueCode.invalid_type,
        expected: ZodParsedType.map,
        received: ctx.parsedType
      });
      return INVALID;
    }
    const keyType = this._def.keyType;
    const valueType = this._def.valueType;
    const pairs = [...ctx.data.entries()].map(([key, value], index) => {
      return {
        key: keyType._parse(new ParseInputLazyPath(ctx, key, ctx.path, [index, "key"])),
        value: valueType._parse(new ParseInputLazyPath(ctx, value, ctx.path, [index, "value"]))
      };
    });
    if (ctx.common.async) {
      const finalMap = /* @__PURE__ */ new Map();
      return Promise.resolve().then(async () => {
        for (const pair of pairs) {
          const key = await pair.key;
          const value = await pair.value;
          if (key.status === "aborted" || value.status === "aborted") {
            return INVALID;
          }
          if (key.status === "dirty" || value.status === "dirty") {
            status.dirty();
          }
          finalMap.set(key.value, value.value);
        }
        return { status: status.value, value: finalMap };
      });
    } else {
      const finalMap = /* @__PURE__ */ new Map();
      for (const pair of pairs) {
        const key = pair.key;
        const value = pair.value;
        if (key.status === "aborted" || value.status === "aborted") {
          return INVALID;
        }
        if (key.status === "dirty" || value.status === "dirty") {
          status.dirty();
        }
        finalMap.set(key.value, value.value);
      }
      return { status: status.value, value: finalMap };
    }
  }
};
ZodMap.create = (keyType, valueType, params) => {
  return new ZodMap({
    valueType,
    keyType,
    typeName: ZodFirstPartyTypeKind.ZodMap,
    ...processCreateParams(params)
  });
};
var ZodSet = class _ZodSet extends ZodType {
  _parse(input) {
    const { status, ctx } = this._processInputParams(input);
    if (ctx.parsedType !== ZodParsedType.set) {
      addIssueToContext(ctx, {
        code: ZodIssueCode.invalid_type,
        expected: ZodParsedType.set,
        received: ctx.parsedType
      });
      return INVALID;
    }
    const def = this._def;
    if (def.minSize !== null) {
      if (ctx.data.size < def.minSize.value) {
        addIssueToContext(ctx, {
          code: ZodIssueCode.too_small,
          minimum: def.minSize.value,
          type: "set",
          inclusive: true,
          exact: false,
          message: def.minSize.message
        });
        status.dirty();
      }
    }
    if (def.maxSize !== null) {
      if (ctx.data.size > def.maxSize.value) {
        addIssueToContext(ctx, {
          code: ZodIssueCode.too_big,
          maximum: def.maxSize.value,
          type: "set",
          inclusive: true,
          exact: false,
          message: def.maxSize.message
        });
        status.dirty();
      }
    }
    const valueType = this._def.valueType;
    function finalizeSet(elements2) {
      const parsedSet = /* @__PURE__ */ new Set();
      for (const element of elements2) {
        if (element.status === "aborted")
          return INVALID;
        if (element.status === "dirty")
          status.dirty();
        parsedSet.add(element.value);
      }
      return { status: status.value, value: parsedSet };
    }
    const elements = [...ctx.data.values()].map((item, i) => valueType._parse(new ParseInputLazyPath(ctx, item, ctx.path, i)));
    if (ctx.common.async) {
      return Promise.all(elements).then((elements2) => finalizeSet(elements2));
    } else {
      return finalizeSet(elements);
    }
  }
  min(minSize, message) {
    return new _ZodSet({
      ...this._def,
      minSize: { value: minSize, message: errorUtil.toString(message) }
    });
  }
  max(maxSize, message) {
    return new _ZodSet({
      ...this._def,
      maxSize: { value: maxSize, message: errorUtil.toString(message) }
    });
  }
  size(size, message) {
    return this.min(size, message).max(size, message);
  }
  nonempty(message) {
    return this.min(1, message);
  }
};
ZodSet.create = (valueType, params) => {
  return new ZodSet({
    valueType,
    minSize: null,
    maxSize: null,
    typeName: ZodFirstPartyTypeKind.ZodSet,
    ...processCreateParams(params)
  });
};
var ZodFunction = class _ZodFunction extends ZodType {
  constructor() {
    super(...arguments);
    this.validate = this.implement;
  }
  _parse(input) {
    const { ctx } = this._processInputParams(input);
    if (ctx.parsedType !== ZodParsedType.function) {
      addIssueToContext(ctx, {
        code: ZodIssueCode.invalid_type,
        expected: ZodParsedType.function,
        received: ctx.parsedType
      });
      return INVALID;
    }
    function makeArgsIssue(args, error) {
      return makeIssue({
        data: args,
        path: ctx.path,
        errorMaps: [ctx.common.contextualErrorMap, ctx.schemaErrorMap, getErrorMap(), en_default].filter((x) => !!x),
        issueData: {
          code: ZodIssueCode.invalid_arguments,
          argumentsError: error
        }
      });
    }
    function makeReturnsIssue(returns, error) {
      return makeIssue({
        data: returns,
        path: ctx.path,
        errorMaps: [ctx.common.contextualErrorMap, ctx.schemaErrorMap, getErrorMap(), en_default].filter((x) => !!x),
        issueData: {
          code: ZodIssueCode.invalid_return_type,
          returnTypeError: error
        }
      });
    }
    const params = { errorMap: ctx.common.contextualErrorMap };
    const fn = ctx.data;
    if (this._def.returns instanceof ZodPromise) {
      const me = this;
      return OK(async function(...args) {
        const error = new ZodError([]);
        const parsedArgs = await me._def.args.parseAsync(args, params).catch((e) => {
          error.addIssue(makeArgsIssue(args, e));
          throw error;
        });
        const result = await Reflect.apply(fn, this, parsedArgs);
        const parsedReturns = await me._def.returns._def.type.parseAsync(result, params).catch((e) => {
          error.addIssue(makeReturnsIssue(result, e));
          throw error;
        });
        return parsedReturns;
      });
    } else {
      const me = this;
      return OK(function(...args) {
        const parsedArgs = me._def.args.safeParse(args, params);
        if (!parsedArgs.success) {
          throw new ZodError([makeArgsIssue(args, parsedArgs.error)]);
        }
        const result = Reflect.apply(fn, this, parsedArgs.data);
        const parsedReturns = me._def.returns.safeParse(result, params);
        if (!parsedReturns.success) {
          throw new ZodError([makeReturnsIssue(result, parsedReturns.error)]);
        }
        return parsedReturns.data;
      });
    }
  }
  parameters() {
    return this._def.args;
  }
  returnType() {
    return this._def.returns;
  }
  args(...items) {
    return new _ZodFunction({
      ...this._def,
      args: ZodTuple.create(items).rest(ZodUnknown.create())
    });
  }
  returns(returnType) {
    return new _ZodFunction({
      ...this._def,
      returns: returnType
    });
  }
  implement(func) {
    const validatedFunc = this.parse(func);
    return validatedFunc;
  }
  strictImplement(func) {
    const validatedFunc = this.parse(func);
    return validatedFunc;
  }
  static create(args, returns, params) {
    return new _ZodFunction({
      args: args ? args : ZodTuple.create([]).rest(ZodUnknown.create()),
      returns: returns || ZodUnknown.create(),
      typeName: ZodFirstPartyTypeKind.ZodFunction,
      ...processCreateParams(params)
    });
  }
};
var ZodLazy = class extends ZodType {
  get schema() {
    return this._def.getter();
  }
  _parse(input) {
    const { ctx } = this._processInputParams(input);
    const lazySchema = this._def.getter();
    return lazySchema._parse({ data: ctx.data, path: ctx.path, parent: ctx });
  }
};
ZodLazy.create = (getter, params) => {
  return new ZodLazy({
    getter,
    typeName: ZodFirstPartyTypeKind.ZodLazy,
    ...processCreateParams(params)
  });
};
var ZodLiteral = class extends ZodType {
  _parse(input) {
    if (input.data !== this._def.value) {
      const ctx = this._getOrReturnCtx(input);
      addIssueToContext(ctx, {
        received: ctx.data,
        code: ZodIssueCode.invalid_literal,
        expected: this._def.value
      });
      return INVALID;
    }
    return { status: "valid", value: input.data };
  }
  get value() {
    return this._def.value;
  }
};
ZodLiteral.create = (value, params) => {
  return new ZodLiteral({
    value,
    typeName: ZodFirstPartyTypeKind.ZodLiteral,
    ...processCreateParams(params)
  });
};
function createZodEnum(values, params) {
  return new ZodEnum({
    values,
    typeName: ZodFirstPartyTypeKind.ZodEnum,
    ...processCreateParams(params)
  });
}
var ZodEnum = class _ZodEnum extends ZodType {
  _parse(input) {
    if (typeof input.data !== "string") {
      const ctx = this._getOrReturnCtx(input);
      const expectedValues = this._def.values;
      addIssueToContext(ctx, {
        expected: util.joinValues(expectedValues),
        received: ctx.parsedType,
        code: ZodIssueCode.invalid_type
      });
      return INVALID;
    }
    if (!this._cache) {
      this._cache = new Set(this._def.values);
    }
    if (!this._cache.has(input.data)) {
      const ctx = this._getOrReturnCtx(input);
      const expectedValues = this._def.values;
      addIssueToContext(ctx, {
        received: ctx.data,
        code: ZodIssueCode.invalid_enum_value,
        options: expectedValues
      });
      return INVALID;
    }
    return OK(input.data);
  }
  get options() {
    return this._def.values;
  }
  get enum() {
    const enumValues = {};
    for (const val of this._def.values) {
      enumValues[val] = val;
    }
    return enumValues;
  }
  get Values() {
    const enumValues = {};
    for (const val of this._def.values) {
      enumValues[val] = val;
    }
    return enumValues;
  }
  get Enum() {
    const enumValues = {};
    for (const val of this._def.values) {
      enumValues[val] = val;
    }
    return enumValues;
  }
  extract(values, newDef = this._def) {
    return _ZodEnum.create(values, {
      ...this._def,
      ...newDef
    });
  }
  exclude(values, newDef = this._def) {
    return _ZodEnum.create(this.options.filter((opt) => !values.includes(opt)), {
      ...this._def,
      ...newDef
    });
  }
};
ZodEnum.create = createZodEnum;
var ZodNativeEnum = class extends ZodType {
  _parse(input) {
    const nativeEnumValues = util.getValidEnumValues(this._def.values);
    const ctx = this._getOrReturnCtx(input);
    if (ctx.parsedType !== ZodParsedType.string && ctx.parsedType !== ZodParsedType.number) {
      const expectedValues = util.objectValues(nativeEnumValues);
      addIssueToContext(ctx, {
        expected: util.joinValues(expectedValues),
        received: ctx.parsedType,
        code: ZodIssueCode.invalid_type
      });
      return INVALID;
    }
    if (!this._cache) {
      this._cache = new Set(util.getValidEnumValues(this._def.values));
    }
    if (!this._cache.has(input.data)) {
      const expectedValues = util.objectValues(nativeEnumValues);
      addIssueToContext(ctx, {
        received: ctx.data,
        code: ZodIssueCode.invalid_enum_value,
        options: expectedValues
      });
      return INVALID;
    }
    return OK(input.data);
  }
  get enum() {
    return this._def.values;
  }
};
ZodNativeEnum.create = (values, params) => {
  return new ZodNativeEnum({
    values,
    typeName: ZodFirstPartyTypeKind.ZodNativeEnum,
    ...processCreateParams(params)
  });
};
var ZodPromise = class extends ZodType {
  unwrap() {
    return this._def.type;
  }
  _parse(input) {
    const { ctx } = this._processInputParams(input);
    if (ctx.parsedType !== ZodParsedType.promise && ctx.common.async === false) {
      addIssueToContext(ctx, {
        code: ZodIssueCode.invalid_type,
        expected: ZodParsedType.promise,
        received: ctx.parsedType
      });
      return INVALID;
    }
    const promisified = ctx.parsedType === ZodParsedType.promise ? ctx.data : Promise.resolve(ctx.data);
    return OK(promisified.then((data) => {
      return this._def.type.parseAsync(data, {
        path: ctx.path,
        errorMap: ctx.common.contextualErrorMap
      });
    }));
  }
};
ZodPromise.create = (schema, params) => {
  return new ZodPromise({
    type: schema,
    typeName: ZodFirstPartyTypeKind.ZodPromise,
    ...processCreateParams(params)
  });
};
var ZodEffects = class extends ZodType {
  innerType() {
    return this._def.schema;
  }
  sourceType() {
    return this._def.schema._def.typeName === ZodFirstPartyTypeKind.ZodEffects ? this._def.schema.sourceType() : this._def.schema;
  }
  _parse(input) {
    const { status, ctx } = this._processInputParams(input);
    const effect = this._def.effect || null;
    const checkCtx = {
      addIssue: (arg) => {
        addIssueToContext(ctx, arg);
        if (arg.fatal) {
          status.abort();
        } else {
          status.dirty();
        }
      },
      get path() {
        return ctx.path;
      }
    };
    checkCtx.addIssue = checkCtx.addIssue.bind(checkCtx);
    if (effect.type === "preprocess") {
      const processed = effect.transform(ctx.data, checkCtx);
      if (ctx.common.async) {
        return Promise.resolve(processed).then(async (processed2) => {
          if (status.value === "aborted")
            return INVALID;
          const result = await this._def.schema._parseAsync({
            data: processed2,
            path: ctx.path,
            parent: ctx
          });
          if (result.status === "aborted")
            return INVALID;
          if (result.status === "dirty")
            return DIRTY(result.value);
          if (status.value === "dirty")
            return DIRTY(result.value);
          return result;
        });
      } else {
        if (status.value === "aborted")
          return INVALID;
        const result = this._def.schema._parseSync({
          data: processed,
          path: ctx.path,
          parent: ctx
        });
        if (result.status === "aborted")
          return INVALID;
        if (result.status === "dirty")
          return DIRTY(result.value);
        if (status.value === "dirty")
          return DIRTY(result.value);
        return result;
      }
    }
    if (effect.type === "refinement") {
      const executeRefinement = (acc) => {
        const result = effect.refinement(acc, checkCtx);
        if (ctx.common.async) {
          return Promise.resolve(result);
        }
        if (result instanceof Promise) {
          throw new Error("Async refinement encountered during synchronous parse operation. Use .parseAsync instead.");
        }
        return acc;
      };
      if (ctx.common.async === false) {
        const inner = this._def.schema._parseSync({
          data: ctx.data,
          path: ctx.path,
          parent: ctx
        });
        if (inner.status === "aborted")
          return INVALID;
        if (inner.status === "dirty")
          status.dirty();
        executeRefinement(inner.value);
        return { status: status.value, value: inner.value };
      } else {
        return this._def.schema._parseAsync({ data: ctx.data, path: ctx.path, parent: ctx }).then((inner) => {
          if (inner.status === "aborted")
            return INVALID;
          if (inner.status === "dirty")
            status.dirty();
          return executeRefinement(inner.value).then(() => {
            return { status: status.value, value: inner.value };
          });
        });
      }
    }
    if (effect.type === "transform") {
      if (ctx.common.async === false) {
        const base = this._def.schema._parseSync({
          data: ctx.data,
          path: ctx.path,
          parent: ctx
        });
        if (!isValid(base))
          return INVALID;
        const result = effect.transform(base.value, checkCtx);
        if (result instanceof Promise) {
          throw new Error(`Asynchronous transform encountered during synchronous parse operation. Use .parseAsync instead.`);
        }
        return { status: status.value, value: result };
      } else {
        return this._def.schema._parseAsync({ data: ctx.data, path: ctx.path, parent: ctx }).then((base) => {
          if (!isValid(base))
            return INVALID;
          return Promise.resolve(effect.transform(base.value, checkCtx)).then((result) => ({
            status: status.value,
            value: result
          }));
        });
      }
    }
    util.assertNever(effect);
  }
};
ZodEffects.create = (schema, effect, params) => {
  return new ZodEffects({
    schema,
    typeName: ZodFirstPartyTypeKind.ZodEffects,
    effect,
    ...processCreateParams(params)
  });
};
ZodEffects.createWithPreprocess = (preprocess, schema, params) => {
  return new ZodEffects({
    schema,
    effect: { type: "preprocess", transform: preprocess },
    typeName: ZodFirstPartyTypeKind.ZodEffects,
    ...processCreateParams(params)
  });
};
var ZodOptional = class extends ZodType {
  _parse(input) {
    const parsedType = this._getType(input);
    if (parsedType === ZodParsedType.undefined) {
      return OK(void 0);
    }
    return this._def.innerType._parse(input);
  }
  unwrap() {
    return this._def.innerType;
  }
};
ZodOptional.create = (type, params) => {
  return new ZodOptional({
    innerType: type,
    typeName: ZodFirstPartyTypeKind.ZodOptional,
    ...processCreateParams(params)
  });
};
var ZodNullable = class extends ZodType {
  _parse(input) {
    const parsedType = this._getType(input);
    if (parsedType === ZodParsedType.null) {
      return OK(null);
    }
    return this._def.innerType._parse(input);
  }
  unwrap() {
    return this._def.innerType;
  }
};
ZodNullable.create = (type, params) => {
  return new ZodNullable({
    innerType: type,
    typeName: ZodFirstPartyTypeKind.ZodNullable,
    ...processCreateParams(params)
  });
};
var ZodDefault = class extends ZodType {
  _parse(input) {
    const { ctx } = this._processInputParams(input);
    let data = ctx.data;
    if (ctx.parsedType === ZodParsedType.undefined) {
      data = this._def.defaultValue();
    }
    return this._def.innerType._parse({
      data,
      path: ctx.path,
      parent: ctx
    });
  }
  removeDefault() {
    return this._def.innerType;
  }
};
ZodDefault.create = (type, params) => {
  return new ZodDefault({
    innerType: type,
    typeName: ZodFirstPartyTypeKind.ZodDefault,
    defaultValue: typeof params.default === "function" ? params.default : () => params.default,
    ...processCreateParams(params)
  });
};
var ZodCatch = class extends ZodType {
  _parse(input) {
    const { ctx } = this._processInputParams(input);
    const newCtx = {
      ...ctx,
      common: {
        ...ctx.common,
        issues: []
      }
    };
    const result = this._def.innerType._parse({
      data: newCtx.data,
      path: newCtx.path,
      parent: {
        ...newCtx
      }
    });
    if (isAsync(result)) {
      return result.then((result2) => {
        return {
          status: "valid",
          value: result2.status === "valid" ? result2.value : this._def.catchValue({
            get error() {
              return new ZodError(newCtx.common.issues);
            },
            input: newCtx.data
          })
        };
      });
    } else {
      return {
        status: "valid",
        value: result.status === "valid" ? result.value : this._def.catchValue({
          get error() {
            return new ZodError(newCtx.common.issues);
          },
          input: newCtx.data
        })
      };
    }
  }
  removeCatch() {
    return this._def.innerType;
  }
};
ZodCatch.create = (type, params) => {
  return new ZodCatch({
    innerType: type,
    typeName: ZodFirstPartyTypeKind.ZodCatch,
    catchValue: typeof params.catch === "function" ? params.catch : () => params.catch,
    ...processCreateParams(params)
  });
};
var ZodNaN = class extends ZodType {
  _parse(input) {
    const parsedType = this._getType(input);
    if (parsedType !== ZodParsedType.nan) {
      const ctx = this._getOrReturnCtx(input);
      addIssueToContext(ctx, {
        code: ZodIssueCode.invalid_type,
        expected: ZodParsedType.nan,
        received: ctx.parsedType
      });
      return INVALID;
    }
    return { status: "valid", value: input.data };
  }
};
ZodNaN.create = (params) => {
  return new ZodNaN({
    typeName: ZodFirstPartyTypeKind.ZodNaN,
    ...processCreateParams(params)
  });
};
var BRAND = /* @__PURE__ */ Symbol("zod_brand");
var ZodBranded = class extends ZodType {
  _parse(input) {
    const { ctx } = this._processInputParams(input);
    const data = ctx.data;
    return this._def.type._parse({
      data,
      path: ctx.path,
      parent: ctx
    });
  }
  unwrap() {
    return this._def.type;
  }
};
var ZodPipeline = class _ZodPipeline extends ZodType {
  _parse(input) {
    const { status, ctx } = this._processInputParams(input);
    if (ctx.common.async) {
      const handleAsync = async () => {
        const inResult = await this._def.in._parseAsync({
          data: ctx.data,
          path: ctx.path,
          parent: ctx
        });
        if (inResult.status === "aborted")
          return INVALID;
        if (inResult.status === "dirty") {
          status.dirty();
          return DIRTY(inResult.value);
        } else {
          return this._def.out._parseAsync({
            data: inResult.value,
            path: ctx.path,
            parent: ctx
          });
        }
      };
      return handleAsync();
    } else {
      const inResult = this._def.in._parseSync({
        data: ctx.data,
        path: ctx.path,
        parent: ctx
      });
      if (inResult.status === "aborted")
        return INVALID;
      if (inResult.status === "dirty") {
        status.dirty();
        return {
          status: "dirty",
          value: inResult.value
        };
      } else {
        return this._def.out._parseSync({
          data: inResult.value,
          path: ctx.path,
          parent: ctx
        });
      }
    }
  }
  static create(a, b) {
    return new _ZodPipeline({
      in: a,
      out: b,
      typeName: ZodFirstPartyTypeKind.ZodPipeline
    });
  }
};
var ZodReadonly = class extends ZodType {
  _parse(input) {
    const result = this._def.innerType._parse(input);
    const freeze = (data) => {
      if (isValid(data)) {
        data.value = Object.freeze(data.value);
      }
      return data;
    };
    return isAsync(result) ? result.then((data) => freeze(data)) : freeze(result);
  }
  unwrap() {
    return this._def.innerType;
  }
};
ZodReadonly.create = (type, params) => {
  return new ZodReadonly({
    innerType: type,
    typeName: ZodFirstPartyTypeKind.ZodReadonly,
    ...processCreateParams(params)
  });
};
function cleanParams(params, data) {
  const p = typeof params === "function" ? params(data) : typeof params === "string" ? { message: params } : params;
  const p2 = typeof p === "string" ? { message: p } : p;
  return p2;
}
function custom(check, _params = {}, fatal) {
  if (check)
    return ZodAny.create().superRefine((data, ctx) => {
      const r = check(data);
      if (r instanceof Promise) {
        return r.then((r2) => {
          if (!r2) {
            const params = cleanParams(_params, data);
            const _fatal = params.fatal ?? fatal ?? true;
            ctx.addIssue({ code: "custom", ...params, fatal: _fatal });
          }
        });
      }
      if (!r) {
        const params = cleanParams(_params, data);
        const _fatal = params.fatal ?? fatal ?? true;
        ctx.addIssue({ code: "custom", ...params, fatal: _fatal });
      }
      return;
    });
  return ZodAny.create();
}
var late = {
  object: ZodObject.lazycreate
};
var ZodFirstPartyTypeKind;
(function(ZodFirstPartyTypeKind2) {
  ZodFirstPartyTypeKind2["ZodString"] = "ZodString";
  ZodFirstPartyTypeKind2["ZodNumber"] = "ZodNumber";
  ZodFirstPartyTypeKind2["ZodNaN"] = "ZodNaN";
  ZodFirstPartyTypeKind2["ZodBigInt"] = "ZodBigInt";
  ZodFirstPartyTypeKind2["ZodBoolean"] = "ZodBoolean";
  ZodFirstPartyTypeKind2["ZodDate"] = "ZodDate";
  ZodFirstPartyTypeKind2["ZodSymbol"] = "ZodSymbol";
  ZodFirstPartyTypeKind2["ZodUndefined"] = "ZodUndefined";
  ZodFirstPartyTypeKind2["ZodNull"] = "ZodNull";
  ZodFirstPartyTypeKind2["ZodAny"] = "ZodAny";
  ZodFirstPartyTypeKind2["ZodUnknown"] = "ZodUnknown";
  ZodFirstPartyTypeKind2["ZodNever"] = "ZodNever";
  ZodFirstPartyTypeKind2["ZodVoid"] = "ZodVoid";
  ZodFirstPartyTypeKind2["ZodArray"] = "ZodArray";
  ZodFirstPartyTypeKind2["ZodObject"] = "ZodObject";
  ZodFirstPartyTypeKind2["ZodUnion"] = "ZodUnion";
  ZodFirstPartyTypeKind2["ZodDiscriminatedUnion"] = "ZodDiscriminatedUnion";
  ZodFirstPartyTypeKind2["ZodIntersection"] = "ZodIntersection";
  ZodFirstPartyTypeKind2["ZodTuple"] = "ZodTuple";
  ZodFirstPartyTypeKind2["ZodRecord"] = "ZodRecord";
  ZodFirstPartyTypeKind2["ZodMap"] = "ZodMap";
  ZodFirstPartyTypeKind2["ZodSet"] = "ZodSet";
  ZodFirstPartyTypeKind2["ZodFunction"] = "ZodFunction";
  ZodFirstPartyTypeKind2["ZodLazy"] = "ZodLazy";
  ZodFirstPartyTypeKind2["ZodLiteral"] = "ZodLiteral";
  ZodFirstPartyTypeKind2["ZodEnum"] = "ZodEnum";
  ZodFirstPartyTypeKind2["ZodEffects"] = "ZodEffects";
  ZodFirstPartyTypeKind2["ZodNativeEnum"] = "ZodNativeEnum";
  ZodFirstPartyTypeKind2["ZodOptional"] = "ZodOptional";
  ZodFirstPartyTypeKind2["ZodNullable"] = "ZodNullable";
  ZodFirstPartyTypeKind2["ZodDefault"] = "ZodDefault";
  ZodFirstPartyTypeKind2["ZodCatch"] = "ZodCatch";
  ZodFirstPartyTypeKind2["ZodPromise"] = "ZodPromise";
  ZodFirstPartyTypeKind2["ZodBranded"] = "ZodBranded";
  ZodFirstPartyTypeKind2["ZodPipeline"] = "ZodPipeline";
  ZodFirstPartyTypeKind2["ZodReadonly"] = "ZodReadonly";
})(ZodFirstPartyTypeKind || (ZodFirstPartyTypeKind = {}));
var instanceOfType = (cls, params = {
  message: `Input not instance of ${cls.name}`
}) => custom((data) => data instanceof cls, params);
var stringType = ZodString.create;
var numberType = ZodNumber.create;
var nanType = ZodNaN.create;
var bigIntType = ZodBigInt.create;
var booleanType = ZodBoolean.create;
var dateType = ZodDate.create;
var symbolType = ZodSymbol.create;
var undefinedType = ZodUndefined.create;
var nullType = ZodNull.create;
var anyType = ZodAny.create;
var unknownType = ZodUnknown.create;
var neverType = ZodNever.create;
var voidType = ZodVoid.create;
var arrayType = ZodArray.create;
var objectType = ZodObject.create;
var strictObjectType = ZodObject.strictCreate;
var unionType = ZodUnion.create;
var discriminatedUnionType = ZodDiscriminatedUnion.create;
var intersectionType = ZodIntersection.create;
var tupleType = ZodTuple.create;
var recordType = ZodRecord.create;
var mapType = ZodMap.create;
var setType = ZodSet.create;
var functionType = ZodFunction.create;
var lazyType = ZodLazy.create;
var literalType = ZodLiteral.create;
var enumType = ZodEnum.create;
var nativeEnumType = ZodNativeEnum.create;
var promiseType = ZodPromise.create;
var effectsType = ZodEffects.create;
var optionalType = ZodOptional.create;
var nullableType = ZodNullable.create;
var preprocessType = ZodEffects.createWithPreprocess;
var pipelineType = ZodPipeline.create;
var ostring = () => stringType().optional();
var onumber = () => numberType().optional();
var oboolean = () => booleanType().optional();
var coerce = {
  string: ((arg) => ZodString.create({ ...arg, coerce: true })),
  number: ((arg) => ZodNumber.create({ ...arg, coerce: true })),
  boolean: ((arg) => ZodBoolean.create({
    ...arg,
    coerce: true
  })),
  bigint: ((arg) => ZodBigInt.create({ ...arg, coerce: true })),
  date: ((arg) => ZodDate.create({ ...arg, coerce: true }))
};
var NEVER = INVALID;

// node_modules/@infinite-canvas/shared/src/model-http.ts
var modelErrorMessages = {
  MODEL_LIST_AUTH: "\u65E0\u6CD5\u83B7\u53D6\u6A21\u578B\u5217\u8868\uFF0C\u8BF7\u68C0\u67E5\u5206\u7EC4\u5BC6\u94A5\u548C\u8BBF\u95EE\u6743\u9650\u3002",
  MODEL_LIST_LIMITED: "\u83B7\u53D6\u6A21\u578B\u5217\u8868\u7684\u8BF7\u6C42\u8FC7\u4E8E\u9891\u7E41\u6216\u989D\u5EA6\u4E0D\u8DB3\uFF0C\u8BF7\u7A0D\u540E\u91CD\u8BD5\u3002",
  MODEL_LIST_CONNECTION: "\u65E0\u6CD5\u8FDE\u63A5\u6A21\u578B\u670D\u52A1\uFF0C\u8BF7\u68C0\u67E5\u6E20\u9053\u5730\u5740\u548C\u7F51\u7EDC\u540E\u91CD\u8BD5\u3002",
  MODEL_PROXY: "\u672C\u6B21\u8BF7\u6C42\u4F7F\u7528\u4E86\u672C\u5730\u4EE3\u7406\uFF0C\u4F46\u65E0\u6CD5\u8FDE\u63A5\u3002\u8BF7\u542F\u52A8\u672C\u5730\u4EE3\u7406\uFF0C\u6216\u5728\u8BBE\u7F6E\u7684\u300C\u672C\u5730\u4EE3\u7406\u300D\u4E2D\u5173\u95ED\u4EE3\u7406\u6A21\u5F0F\u540E\u91CD\u8BD5\u3002",
  MODEL_LIST_FAILED: "\u6682\u65F6\u65E0\u6CD5\u83B7\u53D6\u6A21\u578B\u5217\u8868\uFF0C\u8BF7\u68C0\u67E5\u6E20\u9053\u5730\u5740\u548C\u5217\u8868\u683C\u5F0F\u540E\u91CD\u8BD5\u3002",
  MODEL_CONFIG_MISSING: "\u6240\u9009\u6A21\u578B\u7684\u914D\u7F6E\u5DF2\u4E0D\u53EF\u7528\uFF0C\u8BF7\u68C0\u67E5\u6E20\u9053\u3001\u5BC6\u94A5\u548C\u8C03\u7528\u65B9\u5F0F\u540E\u91CD\u8BD5\u3002",
  MODEL_REFERENCE_MISSING: "\u65E0\u6CD5\u8BFB\u53D6\u53C2\u8003\u7D20\u6750\uFF0C\u8BF7\u91CD\u65B0\u9009\u62E9\u7D20\u6750\u540E\u91CD\u8BD5\u3002",
  MODEL_FAILED: "\u672C\u6B21\u751F\u6210\u672A\u5B8C\u6210\uFF0C\u8BF7\u68C0\u67E5\u6A21\u578B\u914D\u7F6E\u6216\u7A0D\u540E\u91CD\u8BD5\u3002",
  MODEL_AUTH: "\u9274\u6743\u5931\u8D25\uFF0C\u8BF7\u68C0\u67E5 API Key\u3001\u5957\u9910\u6743\u9650\u6216\u6A21\u578B\u6743\u9650",
  MODEL_INVALID_KEY: "\u65E0\u6548\u7684\u4EE4\u724C\uFF0C\u8BF7\u68C0\u67E5 API Key \u662F\u5426\u6B63\u786E",
  MODEL_LIMITED: "\u8BF7\u6C42\u88AB\u9650\u6D41\u6216\u989D\u5EA6\u4E0D\u8DB3\uFF0C\u8BF7\u7A0D\u540E\u91CD\u8BD5",
  MODEL_NOT_FOUND: "\u63A5\u53E3\u5730\u5740\u4E0D\u5B58\u5728\uFF08404\uFF09\uFF0C\u8BF7\u68C0\u67E5 Base URL \u548C\u6A21\u578B\u9009\u62E9",
  MODEL_BAD_GATEWAY: "\u7F51\u5173\u9519\u8BEF\uFF08502\uFF09\uFF0C\u63A5\u53E3\u670D\u52A1\u6682\u65F6\u4E0D\u53EF\u7528\uFF0C\u8BF7\u7A0D\u540E\u91CD\u8BD5",
  MODEL_BUSY: "\u670D\u52A1\u7E41\u5FD9\uFF08503\uFF09\uFF0C\u8BF7\u7A0D\u540E\u91CD\u8BD5",
  MODEL_TIMEOUT: "\u8BF7\u6C42\u8D85\u65F6\uFF0C\u63A5\u53E3\u957F\u65F6\u95F4\u6CA1\u6709\u8FD4\u56DE\uFF0C\u8BF7\u7A0D\u540E\u91CD\u8BD5\u6216\u66F4\u6362\u6E20\u9053",
  MODEL_NETWORK: "Network Error",
  MODEL_TASK_INTERRUPTED: "\u672C\u5730\u7A0B\u5E8F\u5DF2\u505C\u6B62\uFF0C\u751F\u6210\u7ED3\u679C\u672A\u786E\u8BA4\u3002\u8BF7\u5148\u68C0\u67E5\u5DF2\u6709\u7ED3\u679C\uFF0C\u518D\u51B3\u5B9A\u662F\u5426\u91CD\u65B0\u751F\u6210\u3002",
  MODEL_TASK_CANCELLED: "\u5DF2\u505C\u6B62\u7B49\u5F85\u672C\u6B21\u751F\u6210\u3002",
  MODEL_TASK_PAUSED: "\u6682\u65F6\u65E0\u6CD5\u53D6\u5F97\u89C6\u9891\u7ED3\u679C\uFF0C\u53EF\u4EE5\u7A0D\u540E\u7EE7\u7EED\u67E5\u8BE2\u3002",
  MODEL_TASK_CONFLICT: "\u8FD9\u6B21\u751F\u6210\u4E0E\u5F53\u524D\u5185\u5BB9\u4E0D\u5339\u914D\uFF0C\u8BF7\u56DE\u5230\u539F\u753B\u5E03\u6216\u751F\u6210\u8BB0\u5F55\u67E5\u770B\u3002",
  MODEL_VIDEO_CONNECTION_CHANGED: "\u89C6\u9891\u4EFB\u52A1\u7684\u8FDE\u63A5\u5DF2\u66F4\u6539\u3002\u8BF7\u6062\u590D\u539F\u6E20\u9053\u5730\u5740\u548C\u51ED\u636E\u540E\uFF0C\u518D\u67E5\u8BE2\u539F\u4EFB\u52A1\u3002",
  MODEL_VIDEO_CONNECTION_UNVERIFIED: "\u65E0\u6CD5\u6838\u5B9E\u89C6\u9891\u4EFB\u52A1\u539F\u6765\u4F7F\u7528\u7684\u8FDE\u63A5\u3002\u8BF7\u5728\u8282\u70B9\u4FE1\u606F\u4E2D\u67E5\u770B\u4EFB\u52A1 ID\uFF0C\u5E76\u5230\u539F\u6E20\u9053\u67E5\u770B\u7ED3\u679C\u3002",
  MODEL_LOCAL_VIDEO_CONNECTION_UNVERIFIED: "\u65E0\u6CD5\u6838\u5B9E\u89C6\u9891\u4EFB\u52A1\u539F\u6765\u4F7F\u7528\u7684\u8FDE\u63A5\u3002\u8BF7\u5230\u63D0\u4EA4\u65F6\u6240\u7528\u6E20\u9053\uFF0C\u6839\u636E\u63D0\u4EA4\u65F6\u95F4\u548C\u5185\u5BB9\u67E5\u770B\u751F\u6210\u8BB0\u5F55\u3002",
  MODEL_VIDEO_RECEIPT_UNSAVED: "\u89C6\u9891\u4EFB\u52A1\u5DF2\u63D0\u4EA4\uFF0C\u6682\u65F6\u65E0\u6CD5\u786E\u8BA4\u4FDD\u5B58\u3002\u8BF7\u70B9\u51FB\u300C\u83B7\u53D6\u4EFB\u52A1\u72B6\u6001\u300D\u91CD\u8BD5\u3002",
  MODEL_TASK_FAILED: "\u89C6\u9891\u751F\u6210\u672A\u5B8C\u6210\uFF0C\u8BF7\u8C03\u6574\u5185\u5BB9\u6216\u53C2\u8003\u7D20\u6750\u540E\u91CD\u8BD5\u3002",
  MODEL_TASK_MISSING: "\u627E\u4E0D\u5230\u8FD9\u4E2A\u751F\u6210\u4EFB\u52A1\uFF0C\u8BF7\u786E\u8BA4\u5F53\u524D\u6253\u5F00\u7684\u662F\u63D0\u4EA4\u4EFB\u52A1\u65F6\u7684\u5DE5\u4F5C\u533A\u3002",
  MODEL_UNAVAILABLE: "\u65E0\u6CD5\u8FDE\u63A5\u672C\u5730\u7A0B\u5E8F\uFF0C\u8BF7\u91CD\u65B0\u6253\u5F00\u542F\u52A8\u65F6\u663E\u793A\u7684\u5730\u5740\u540E\u91CD\u8BD5\u3002",
  MODEL_RESULT_MISSING: "\u672A\u80FD\u8BFB\u53D6\u751F\u6210\u7ED3\u679C\uFF0C\u8BF7\u7A0D\u540E\u67E5\u8BE2\u4EFB\u52A1\u6216\u68C0\u67E5\u6A21\u578B\u914D\u7F6E\u3002",
  SCRIPT_STORAGE_REQUIRED: "\u6B64\u53C2\u8003\u7D20\u6750\u9700\u8981\u516C\u5F00\u94FE\u63A5\uFF0C\u8BF7\u5148\u5728\u8BBE\u7F6E\u7684\u300C\u5BF9\u8C61\u5B58\u50A8\u300D\u4E2D\u586B\u5199\u4E0A\u4F20\u4FE1\u606F\uFF0C\u6216\u6539\u7528\u516C\u5F00\u94FE\u63A5\u3002",
  SCRIPT_STORAGE_PUBLIC_URL_REQUIRED: "\u8BF7\u5728\u300C\u5BF9\u8C61\u5B58\u50A8\u300D\u4E2D\u586B\u5199\u53EF\u516C\u5F00\u8BBF\u95EE\u7684\u5730\u5740\uFF0C\u672C\u673A\u6216\u5185\u7F51\u5730\u5740\u65E0\u6CD5\u7528\u4E8E\u751F\u6210\u3002",
  SCRIPT_STORAGE_UPLOAD_FAILED: "\u53C2\u8003\u7D20\u6750\u4E0A\u4F20\u5931\u8D25\uFF0C\u8BF7\u68C0\u67E5\u5BF9\u8C61\u5B58\u50A8\u5730\u5740\u3001\u5BC6\u94A5\u3001\u5199\u5165\u6743\u9650\u548C\u8DE8\u57DF\u8BBE\u7F6E\u540E\u91CD\u8BD5\u3002",
  SCRIPT_VIDEO_REFERENCES_UNSUPPORTED: "\u6B64\u8C03\u7528\u65B9\u5F0F\u4E0D\u652F\u6301\u5F53\u524D\u53C2\u8003\u7D20\u6750\u7EC4\u5408\uFF0C\u8BF7\u6309\u811A\u672C\u8BF4\u660E\u8C03\u6574\u7D20\u6750\u6216\u66F4\u6362\u8C03\u7528\u65B9\u5F0F\u3002",
  SCRIPT_IMAGE_REQUIRED: "\u8BF7\u8FDE\u63A5\u4E00\u5F20\u53C2\u8003\u56FE\u7247\u540E\u91CD\u8BD5\u3002",
  SCRIPT_IMAGE_AUDIO_REQUIRED: "\u6B64\u8C03\u7528\u65B9\u5F0F\u9700\u8981\u4E00\u5F20\u56FE\u7247\u548C\u4E00\u6BB5\u97F3\u9891\uFF0C\u8BF7\u8C03\u6574\u53C2\u8003\u7D20\u6750\u540E\u91CD\u8BD5\u3002",
  SCRIPT_AUDIO_RESULT_MISSING: "\u8FD4\u56DE\u5185\u5BB9\u4E2D\u6CA1\u6709\u53EF\u64AD\u653E\u7684\u97F3\u9891\uFF0C\u8BF7\u786E\u8BA4\u6240\u9009\u6A21\u578B\u652F\u6301\u97F3\u9891\u751F\u6210\u3002",
  SCRIPT_REFERENCE_URL_REQUIRED: "\u6B64\u8C03\u7528\u65B9\u5F0F\u7684\u89C6\u9891\u53C2\u8003\u7D20\u6750\u9700\u8981\u516C\u5F00\u94FE\u63A5\uFF0C\u8BF7\u66FF\u6362\u672C\u5730\u6587\u4EF6\u540E\u91CD\u8BD5\u3002",
  SCRIPT_REFERENCE_READ_FAILED: "\u65E0\u6CD5\u8BFB\u53D6\u53C2\u8003\u7D20\u6750\uFF0C\u8BF7\u91CD\u65B0\u4E0A\u4F20\u7D20\u6750\uFF0C\u6216\u5728\u8BBE\u7F6E\u4E2D\u542F\u7528\u672C\u5730\u4EE3\u7406\u540E\u91CD\u8BD5\u3002",
  SCRIPT_IMAGE_SIZE_REQUIRED: "\u6B64\u8C03\u7528\u65B9\u5F0F\u9700\u8981\u6307\u5B9A\u56FE\u7247\u5C3A\u5BF8\uFF0C\u8BF7\u9009\u62E9\u5206\u8FA8\u7387\u548C\u6BD4\u4F8B\u540E\u91CD\u8BD5\u3002",
  SCRIPT_ENTRY_REQUIRED: "\u811A\u672C\u9700\u8981\u5B9A\u4E49 main(params)\uFF0C\u8BF7\u4F7F\u7528\u521D\u59CB\u6A21\u677F\u8865\u9F50\u3002",
  SCRIPT_NOT_IMPLEMENTED: "\u811A\u672C\u5C1A\u672A\u586B\u5199\u8C03\u7528\u5185\u5BB9\uFF0C\u8BF7\u5148\u7F16\u8F91\u5B8C\u6210\u540E\u91CD\u8BD5\u3002",
  SCRIPT_TEXT_INCOMPLETE: "\u6587\u672C\u5C1A\u672A\u751F\u6210\u5B8C\u6574\uFF0C\u8BF7\u7F29\u77ED\u5185\u5BB9\u8981\u6C42\u540E\u91CD\u8BD5\u3002"
};
var ModelExecutionError = class extends Error {
  constructor(code, detail) {
    super(detail ?? modelErrorMessages[code]);
    this.code = code;
    this.detail = detail;
  }
  code;
  detail;
};
var modelResourceSchema = external_exports.object({ collection: external_exports.enum(["images", "media"]), key: external_exports.string() });
var modelCallSchema = external_exports.object({
  groupId: external_exports.string(),
  model: external_exports.string(),
  scriptId: external_exports.string(),
  script: external_exports.string(),
  systemPrompt: external_exports.string(),
  reasoningEffort: external_exports.enum(["auto", "low", "medium", "high", "xhigh"])
}).strict();
var sourceSchema = external_exports.union([modelResourceSchema, external_exports.object({ url: external_exports.string().url() })]);
var localModelRequestSchema = external_exports.object({
  action: external_exports.enum(["image", "audio", "text", "video", "video-query"]),
  call: modelCallSchema,
  prompt: external_exports.string().optional(),
  images: external_exports.array(sourceSchema).optional(),
  videos: external_exports.array(sourceSchema).optional(),
  audios: external_exports.array(sourceSchema).optional(),
  messages: external_exports.array(external_exports.object({ role: external_exports.enum(["system", "user", "assistant"]), content: external_exports.union([external_exports.string(), external_exports.array(external_exports.union([external_exports.object({ type: external_exports.literal("text"), text: external_exports.string() }), external_exports.object({ type: external_exports.literal("image_url"), image_url: sourceSchema })]))]) })).optional(),
  options: external_exports.record(external_exports.unknown()).optional()
}).strict();
var pluginTaskTargetSchema = external_exports.object({ page: external_exports.literal("plugin"), pluginId: external_exports.string().min(1), packageName: external_exports.string().min(1), projectId: external_exports.string().min(1).optional(), workId: external_exports.string().min(1).optional() }).strict();
var remoteVideoIdentitySchema = external_exports.object({ id: external_exports.string().min(1), model: external_exports.string().min(1), scriptId: external_exports.string().min(1), script: external_exports.string().min(1) }).strict();
var videoChannelFingerprintSchema = external_exports.string().regex(/^[a-f0-9]{64}$/);
var pluginVideoResult = external_exports.object({
  storageKey: external_exports.string().min(1).optional(),
  url: external_exports.string().url().regex(/^https?:\/\//i).optional(),
  mimeType: external_exports.string().min(1),
  width: external_exports.number().optional(),
  height: external_exports.number().optional(),
  durationMs: external_exports.number().optional()
}).strict().refine((value) => value.storageKey !== void 0 !== (value.url !== void 0));
var pluginVideoReceiptSchema = external_exports.object({
  id: external_exports.string().regex(/^[a-f0-9]{64}$/),
  target: pluginTaskTargetSchema,
  state: external_exports.discriminatedUnion("status", [
    external_exports.object({ status: external_exports.literal("pending"), task: remoteVideoIdentitySchema, channelFingerprint: videoChannelFingerprintSchema }).strict(),
    external_exports.object({ status: external_exports.literal("failed") }).strict(),
    external_exports.object({ status: external_exports.literal("completed"), result: pluginVideoResult }).strict()
  ])
}).strict();
var modelTaskTargetSchema = external_exports.discriminatedUnion("page", [
  external_exports.object({ page: external_exports.literal("canvas"), projectId: external_exports.string(), nodeId: external_exports.string(), slotId: external_exports.string().optional() }).strict(),
  external_exports.object({ page: external_exports.enum(["image", "video"]), recordId: external_exports.string() }).strict(),
  pluginTaskTargetSchema
]);
var taskSubmissionSchema = external_exports.object({ taskId: external_exports.string().min(1), target: modelTaskTargetSchema.optional(), request: localModelRequestSchema }).strict();

// packages/server/src/models/strata-lifecycle.ts
import { randomUUID as randomUUID2 } from "node:crypto";
import { readFile } from "node:fs/promises";

// packages/server/src/models/strata-lease-protocol.ts
import { spawnSync } from "node:child_process";
import { constants, closeSync, fstatSync, fsyncSync, lstatSync, mkdirSync, openSync, readFileSync, readdirSync, realpathSync, renameSync, unlinkSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { randomUUID } from "node:crypto";
import { setTimeout as delay } from "node:timers/promises";
var paused = (detail) => new ModelExecutionError("MODEL_TASK_PAUSED", detail);
var idPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
var uid = () => process.getuid?.();
var isMissing = (e) => e?.code === "ENOENT";
var record = (v) => !!v && typeof v === "object" && !Array.isArray(v);
function drainIdentity(v) {
  if (!record(v) || typeof v.invocation !== "string" || !/^[a-f0-9]{32}$/i.test(v.invocation) || typeof v.pid !== "number" || !Number.isSafeInteger(v.pid) || v.pid <= 0 || typeof v.bootId !== "string" || !idPattern.test(v.bootId) || typeof v.pidStartTime !== "string" || !/^\d+$/.test(v.pidStartTime) || typeof v.contractSha256 !== "string" || !/^[a-f0-9]{64}$/i.test(v.contractSha256)) throw paused("Strata \u63A7\u5236\u5B9E\u4F8B\u8BC1\u660E\u65E0\u6548");
  return { invocation: v.invocation, pid: v.pid, bootId: v.bootId, pidStartTime: v.pidStartTime, contractSha256: v.contractSha256 };
}
var sameDrain = (a, b) => a.invocation === b.invocation && a.pid === b.pid && a.bootId === b.bootId && a.pidStartTime === b.pidStartTime && a.contractSha256 === b.contractSha256;
function privateStat(s, kind) {
  if ((kind === "file" ? !s.isFile() || s.nlink !== 1 : !s.isDirectory()) || (s.mode & 63) !== 0 || uid() !== void 0 && s.uid !== uid()) throw paused("\u79DF\u7EA6\u79C1\u6709\u8DEF\u5F84\u8EAB\u4EFD\u6216\u6743\u9650\u65E0\u6548");
}
function privateDirectory(p) {
  mkdirSync(p, { recursive: true, mode: 448 });
  privateStat(lstatSync(p), "directory");
  if (realpathSync(p) !== resolve(p)) throw paused("\u79DF\u7EA6\u76EE\u5F55\u4E0D\u5F97\u7ECF\u7B26\u53F7\u94FE\u63A5\u8BBF\u95EE");
}
function privateRead(p) {
  let fd;
  try {
    fd = openSync(p, constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK);
  } catch (e) {
    if (isMissing(e)) return void 0;
    throw e;
  }
  try {
    const s = fstatSync(fd);
    privateStat(s, "file");
    if (s.size > 16384) throw paused("\u79DF\u7EA6\u8BB0\u5F55\u8FC7\u5927");
    return JSON.parse(readFileSync(fd, "utf8"));
  } finally {
    closeSync(fd);
  }
}
function syncDir(p) {
  const fd = openSync(p, constants.O_RDONLY | constants.O_DIRECTORY);
  try {
    fsyncSync(fd);
  } finally {
    closeSync(fd);
  }
}
function privateWrite(p, value, beforeRename) {
  const temp = p + "." + randomUUID() + ".tmp";
  const fd = openSync(temp, constants.O_WRONLY | constants.O_CREAT | constants.O_EXCL | constants.O_NOFOLLOW, 384);
  try {
    writeFileSync(fd, JSON.stringify(value));
    fsyncSync(fd);
  } catch (e) {
    try {
      unlinkSync(temp);
    } catch {
    }
    throw e;
  } finally {
    closeSync(fd);
  }
  try {
    beforeRename?.();
    renameSync(temp, p);
    syncDir(dirname(p));
  } catch (e) {
    try {
      unlinkSync(temp);
    } catch {
    }
    throw e;
  }
}
function sameFile(a, b) {
  return a.dev === b.dev && a.ino === b.ino;
}
async function withStrataLeaseLock(leaseFile, work, options = {}) {
  const root = dirname(resolve(leaseFile));
  privateDirectory(root);
  const path = resolve(leaseFile) + ".lock";
  const fd = openSync(path, constants.O_RDWR | constants.O_CREAT | constants.O_NOFOLLOW | constants.O_NONBLOCK, 384);
  try {
    const original = fstatSync(fd);
    privateStat(original, "file");
    const assertLocked = () => {
      const current = lstatSync(path);
      privateStat(current, "file");
      if (!sameFile(original, current) || !sameFile(original, fstatSync(fd))) throw paused("\u5171\u4EAB\u79DF\u7EA6\u9501\u5DF2\u88AB\u66FF\u6362");
    };
    const deadline = performance.now() + (options.timeoutMs ?? 5e3);
    for (; ; ) {
      options.signal?.throwIfAborted();
      assertLocked();
      const r = spawnSync("/usr/bin/flock", ["-x", "-n", "-E", "75", "3"], { stdio: ["ignore", "ignore", "pipe", fd], timeout: 2e3 });
      if (!r.error && r.status === 0) break;
      if (r.error || r.status !== 75) throw paused("\u5171\u4EAB\u79DF\u7EA6 flock \u4E0D\u53EF\u7528");
      if (performance.now() >= deadline) throw paused("\u5171\u4EAB\u79DF\u7EA6\u9501\u5FD9");
      await delay(20, void 0, { signal: options.signal });
    }
    assertLocked();
    options.signal?.throwIfAborted();
    return await work(assertLocked);
  } finally {
    closeSync(fd);
  }
}
function readLeaseIdentity(v, caller) {
  if (caller !== "canvas-lab" && caller !== "strata-caller") throw paused("\u672A\u77E5\u79DF\u7EA6\u8C03\u7528\u8005");
  if (!record(v) || typeof v.id !== "string" || !idPattern.test(v.id) || typeof v.owner !== "string" || !v.owner.startsWith("canvas-lab-strata-") || !Array.isArray(v.resources) || v.resources.length !== 1 || v.resources[0] !== "gpu:0" || typeof v.expiresAt !== "string" || !Number.isFinite(Date.parse(v.expiresAt)) || !record(v.metadata)) throw paused("\u79DF\u7EA6\u8EAB\u4EFD\u65E0\u6548");
  const m = v.metadata;
  if (m.caller !== caller || m.serviceId !== "strata-qwen4" || typeof m.pid !== "number" || !Number.isSafeInteger(m.pid) || m.pid <= 0 || typeof m.bootId !== "string" || !idPattern.test(m.bootId) || typeof m.pidStartTime !== "string" || !/^\d+$/.test(m.pidStartTime)) throw paused("\u79DF\u7EA6\u6240\u6709\u8005\u8EAB\u4EFD\u65E0\u6548");
  return { id: v.id, owner: v.owner, resources: ["gpu:0"], expiresAt: v.expiresAt, metadata: { caller, serviceId: "strata-qwen4", pid: m.pid, bootId: m.bootId, pidStartTime: m.pidStartTime } };
}
function sameLeaseIdentity(a, b) {
  return a.id === b.id && a.owner === b.owner && a.metadata.caller === b.metadata.caller && a.metadata.serviceId === b.metadata.serviceId && a.metadata.pid === b.metadata.pid && a.metadata.bootId === b.metadata.bootId && a.metadata.pidStartTime === b.metadata.pidStartTime;
}
function hookReceipt(v) {
  if (!record(v) || v.version !== 1 || typeof v.id !== "string" || !idPattern.test(v.id) || typeof v.owner !== "string" || !v.owner.startsWith("canvas-lab-strata-") || !Array.isArray(v.resources) || v.resources.length !== 1 || v.resources[0] !== "gpu:0" || typeof v.expiresAt !== "string" || !Number.isFinite(Date.parse(v.expiresAt))) throw paused("\u5171\u4EAB\u79DF\u7EA6\u51ED\u636E\u65E0\u6548");
  return { version: 1, id: v.id, owner: v.owner, resources: ["gpu:0"], expiresAt: v.expiresAt };
}
function pointer(l) {
  return { version: 1, id: l.id, owner: l.owner, resources: ["gpu:0"], expiresAt: l.expiresAt };
}
function lookup(v, id) {
  if (!record(v) || !record(v.leases)) throw paused("Hive \u5360\u7528\u72B6\u6001\u4E0D\u53EF\u786E\u8BA4");
  const gpuIds = [];
  for (const [k, l] of Object.entries(v.leases)) {
    if (!record(l) || l.id !== k || !Array.isArray(l.resources) || !l.resources.every((r) => typeof r === "string")) throw paused("Hive \u5360\u7528\u8BB0\u5F55\u65E0\u6548");
    if (l.resources.some((r) => r === "gpu:0" || r === "gpu:exclusive")) gpuIds.push(k);
  }
  return { current: Object.hasOwn(v.leases, id) ? v.leases[id] : void 0, gpuIds };
}
function createStrataLeaseProtocol(options) {
  const file = resolve(options.leaseFile), journal = file + ".recovery", now = options.now ?? Date.now;
  const own = (v) => readLeaseIdentity(v, options.caller);
  const pathFor = (l) => join(journal, l.id + ".json");
  const intentPath = join(journal, "acquire-" + options.caller + ".json");
  const handoff = join(journal, "graphics-handoff.json");
  const blockHandoff = () => privateWrite(handoff, { version: 1, state: "blocked" });
  const validateRequest = (v) => {
    if (!record(v)) throw paused("\u83B7\u53D6\u79DF\u7EA6\u610F\u56FE\u65E0\u6548");
    const l = own({ ...v, id: "00000000-0000-0000-0000-000000000000", expiresAt: (/* @__PURE__ */ new Date(0)).toISOString() });
    return { owner: l.owner, resources: l.resources, metadata: l.metadata };
  };
  const sameRequest = (l, r) => l.owner === r.owner && sameLeaseIdentity(l, { ...l, ...r });
  const readIntent = () => {
    const v = privateRead(intentPath);
    if (v === void 0) return void 0;
    if (!record(v) || v.version !== 1) throw paused("\u83B7\u53D6\u79DF\u7EA6\u610F\u56FE\u65E0\u6548");
    return validateRequest(v.request);
  };
  const clearIntent = () => {
    unlinkSync(intentPath);
    syncDir(journal);
  };
  const readRecovery = (l) => {
    const v = privateRead(pathFor(l));
    if (v === void 0) return void 0;
    if (!record(v) || v.version !== 1 || !["held", "draining", "barrier-intent", "drained", "release-intent", "released"].includes(String(v.phase))) throw paused("\u6062\u590D\u8BB0\u5F55\u65E0\u6548");
    const lease = own(v.lease);
    if (!sameLeaseIdentity(lease, l)) throw paused("\u6062\u590D\u8BB0\u5F55\u8EAB\u4EFD\u4E0D\u5339\u914D");
    return { version: 1, lease, phase: v.phase };
  };
  const save = (l, phase, guard) => privateWrite(pathFor(l), { version: 1, lease: l, phase }, guard);
  const readPointer = () => {
    const v = privateRead(file);
    return v === void 0 ? void 0 : hookReceipt(v);
  };
  const matches = (p, l) => p?.id === l.id && p.owner === l.owner;
  const finalizeReleased = (l, check) => {
    const p = readPointer();
    check();
    save(l, "released");
    if (matches(p, l)) {
      check();
      unlinkSync(file);
      syncDir(dirname(file));
    }
  };
  const occupied = async (l, signal) => {
    signal?.throwIfAborted();
    const v = lookup(await options.io.occupancy(signal), l.id);
    signal?.throwIfAborted();
    return v;
  };
  const live = async (l, signal) => {
    const v = await occupied(l, signal), current = own(v.current);
    if (!sameLeaseIdentity(current, l) || Date.parse(current.expiresAt) <= now() || v.gpuIds.length !== 1 || v.gpuIds[0] !== l.id) throw paused("Hive \u72EC\u5360\u79DF\u7EA6\u8EAB\u4EFD\u6216\u6709\u6548\u671F\u4E0D\u5339\u914D");
    return current;
  };
  const locked = (work, signal) => withStrataLeaseLock(file, async (check) => {
    privateDirectory(journal);
    return work(check);
  }, { timeoutMs: options.lockTimeoutMs, signal });
  const publishLocked = async (l, check, signal) => {
    const current = await live(l), old = readRecovery(l), p = readPointer();
    if (old && old.phase !== "held") throw paused("\u79DF\u7EA6\u5DF2\u8FDB\u5165\u91CA\u653E\u6D41\u7A0B");
    if (p && p.id === l.id && !matches(p, l)) throw paused("\u5171\u4EAB\u79DF\u7EA6\u51ED\u636E\u8EAB\u4EFD\u4E0D\u5339\u914D");
    check();
    signal?.throwIfAborted();
    blockHandoff();
    save(current, "held");
    privateWrite(file, pointer(current));
    return current;
  };
  const findAcquired = async (r) => {
    const raw = await options.io.occupancy(), all = lookup(raw, "");
    if (!record(raw) || !record(raw.leases)) throw paused("Hive \u5360\u7528\u72B6\u6001\u4E0D\u53EF\u786E\u8BA4");
    const found = Object.values(raw.leases).filter((v) => record(v) && v.owner === r.owner);
    if (found.length === 0) return void 0;
    if (found.length !== 1) throw paused("\u83B7\u53D6\u79DF\u7EA6\u8EAB\u4EFD\u91CD\u590D");
    const l = own(found[0]);
    if (!sameRequest(l, r) || Date.parse(l.expiresAt) <= now() || all.gpuIds.length !== 1 || all.gpuIds[0] !== l.id) throw paused("\u83B7\u53D6\u79DF\u7EA6\u8EAB\u4EFD\u6216\u72EC\u5360\u72B6\u6001\u4E0D\u5339\u914D");
    return l;
  };
  return {
    /** Durable intent before the single POST. A lost response is reconciled
     * only against exact identity; no retry on absence (a late POST may land). */
    async acquire(request, send, signal) {
      const r = validateRequest(request);
      return locked(async (check) => {
        if (readIntent()) throw paused("\u5B58\u5728\u672A\u786E\u8BA4\u83B7\u53D6\u79DF\u7EA6\u610F\u56FE\uFF0C\u7981\u6B62\u91CD\u590D\u53D1\u9001");
        const other = options.caller === "canvas-lab" ? "strata-caller" : "canvas-lab";
        if (privateRead(join(journal, "acquire-" + other + ".json")) !== void 0) throw paused("\u5176\u4ED6\u8C03\u7528\u8005\u5B58\u5728\u672A\u786E\u8BA4\u83B7\u53D6\u610F\u56FE");
        if (options.requireHandoffIdentity && !verifiedHandoffLocked(file, journal, await options.requireHandoffIdentity(), check)) throw paused("\u65E7 Strata \u63A7\u5236\u52A8\u4F5C\u6216\u521D\u59CB\u8FD0\u884C\u8FB9\u754C\u672A\u786E\u8BA4");
        if (lookup(await options.io.occupancy(), "").gpuIds.length) throw paused("Hive GPU \u5DF2\u6709\u79DF\u7EA6");
        check();
        signal?.throwIfAborted();
        const previousProof = privateRead(handoff);
        blockHandoff();
        privateWrite(intentPath, { version: 1, request: r });
        let response, responded = false, sendError;
        try {
          response = await send();
          responded = true;
        } catch (e) {
          sendError = e;
        }
        if (!responded && record(sendError) && sendError.definitelyNotAcquired === true) {
          check();
          clearIntent();
          check();
          if (previousProof !== void 0) privateWrite(handoff, previousProof);
          throw sendError;
        }
        const current = await findAcquired(r);
        if (!current) throw paused("\u83B7\u53D6\u79DF\u7EA6\u7ED3\u679C\u672A\u786E\u8BA4\uFF0C\u4FDD\u7559\u610F\u56FE");
        if (responded && !sameLeaseIdentity(own(response), current)) throw paused("\u83B7\u53D6\u79DF\u7EA6\u54CD\u5E94\u8EAB\u4EFD\u4E0D\u5339\u914D");
        const result = await publishLocked(current, check);
        check();
        clearIntent();
        return result;
      }, signal);
    },
    /** Read/reconcile only an exact pending intent; never issue a new POST.
     * Authorization to adopt/recover a dead owner is checked by Lifecycle. */
    async pendingAcquire() {
      return locked(async () => readIntent());
    },
    async recoverAcquire(allow) {
      return locked(async (check) => {
        const r = readIntent();
        if (!r) return void 0;
        if (!await allow(r)) throw paused("\u672A\u786E\u8BA4\u83B7\u53D6\u79DF\u7EA6\u610F\u56FE\u6240\u6709\u6743");
        const current = await findAcquired(r);
        if (!current) throw paused("\u83B7\u53D6\u79DF\u7EA6\u610F\u56FE\u4ECD\u672A\u786E\u8BA4\uFF0C\u7981\u6B62\u91CD\u53D1");
        const result = await publishLocked(current, check);
        check();
        clearIntent();
        return result;
      });
    },
    async check(lease, signal) {
      const l = own(lease);
      return locked(async () => {
        const old = readRecovery(l), p = readPointer();
        if (!old || old.phase !== "held" || !matches(p, l)) throw paused("\u7F3A\u5C11\u53EF\u6267\u884C\u81EA\u6709\u79DF\u7EA6\u51ED\u636E");
        return live(l, signal);
      }, signal);
    },
    /** Only after a confirmed acquire; uncertain acquire intent belongs to Lifecycle. */
    async publish(lease, signal) {
      if (options.requireHandoffIdentity) throw paused("\u771F\u5B9E\u8D44\u6E90\u534F\u8BAE\u5FC5\u987B\u7ECF\u6301\u4E45\u5316\u83B7\u53D6\u610F\u56FE");
      const l = own(lease);
      return locked(async (check) => {
        return publishLocked(l, check, signal);
      }, signal);
    },
    async renew(lease, signal) {
      const l = own(lease);
      return locked(async (check) => {
        const old = readRecovery(l), p = readPointer();
        if (!old || old.phase === "released") throw paused("\u4E0D\u80FD\u7EED\u79DF\u975E\u81EA\u6709\u51ED\u636E");
        const fenced = old.phase === "draining" || old.phase === "barrier-intent" || old.phase === "drained";
        if (fenced && p !== void 0 || !fenced && !matches(p, l) && !(old.phase === "release-intent" && !p)) throw paused("\u4E0D\u80FD\u7EED\u79DF\u975E\u81EA\u6709\u51ED\u636E");
        const confirmedExpiry = Math.min(Date.parse(l.expiresAt), Date.parse(old.lease.expiresAt), p ? Date.parse(p.expiresAt) : Infinity);
        const assertConfirmed = () => {
          check();
          signal?.throwIfAborted();
          if (now() >= confirmedExpiry) throw paused("Strata \u6700\u540E\u786E\u8BA4\u7684\u79DF\u7EA6\u6709\u6548\u671F\u5DF2\u5230");
        };
        assertConfirmed();
        const before = await live(l, signal);
        assertConfirmed();
        const result = own(await options.io.heartbeat(before, signal));
        assertConfirmed();
        if (!sameLeaseIdentity(result, before) || Date.parse(result.expiresAt) <= now()) throw paused("\u7EED\u79DF\u8FD4\u56DE\u8EAB\u4EFD\u4E0D\u5339\u914D");
        const current = await live(before, signal);
        assertConfirmed();
        save(current, old.phase, assertConfirmed);
        const confirmOrRestore = () => {
          check();
          try {
            assertConfirmed();
          } catch (e) {
            check();
            save(old.lease, old.phase);
            throw e;
          }
        };
        confirmOrRestore();
        if (!fenced && p) privateWrite(file, pointer(current), confirmOrRestore);
        return current;
      }, signal);
    },
    /** Revoke the legacy Hook pointer BEFORE the FIFO barrier. The live
     * lease and private recovery record stay in custody. The callback must
     * send at most one nonblocking /unload request, verify its terminal
     * acknowledgement and the same service identity, health and GPU idle.
     * A lost response is NOT retryable merely because status says idle.
     * No new writer may publish or renew a fenced pointer. */
    async fenceAndConfirm(lease, identity, barrier) {
      const l = own(lease), expected = drainIdentity(identity);
      return locked(async (check) => {
        const old = readRecovery(l), p = readPointer();
        if (!old || !["held", "draining"].includes(old.phase)) throw paused("\u63A7\u5236\u52A8\u4F5C\u672A\u786E\u8BA4\u6216\u79DF\u7EA6\u4E0D\u53EF\u91CD\u65B0\u56F4\u680F");
        if (p && !matches(p, l)) throw paused("\u4E0D\u80FD\u64A4\u9500\u5176\u4ED6\u6240\u6709\u8005\u7684\u52A0\u8F7D\u51ED\u636E");
        if (old.phase === "held" && !p) throw paused("\u7F3A\u5C11\u52A0\u8F7D\u51ED\u636E");
        const before = await live(l);
        check();
        blockHandoff();
        save(before, "draining");
        if (p) {
          unlinkSync(file);
          syncDir(dirname(file));
        }
        const current = await live(l);
        check();
        save(current, "barrier-intent");
        const result = await barrier();
        const after = await live(l);
        check();
        if (result?.status === "busy") {
          save(after, "draining");
          throw paused("Strata FIFO \u6B63\u5FD9\uFF0C\u672A\u786E\u8BA4\u5378\u8F7D");
        }
        if (result?.status !== "unloaded" && result?.status !== "not loaded" || !sameDrain(expected, drainIdentity(result.identity))) throw paused("Strata \u5378\u8F7D\u56DE\u6267\u6216\u5B9E\u4F8B\u672A\u786E\u8BA4");
        save(after, "drained");
        privateWrite(handoff, { version: 1, state: "unloaded", lease: after, identity: expected });
      });
    },
    /** Terminal proof is provided by Lifecycle under this lock, never by the UI.
     * If DELETE acknowledgement is lost, only authoritative absence permits
     * finalization. Do not touch the new owner's pointer. No model side effect here. */
    async release(lease, proveTerminal) {
      const l = own(lease);
      return locked(async (check) => {
        const old = readRecovery(l);
        if (!old) throw paused("\u7F3A\u5C11\u81EA\u6709\u6062\u590D\u8BB0\u5F55");
        if (old.phase === "draining" || old.phase === "barrier-intent") throw paused("\u56F4\u680F\u7EC8\u6001\u672A\u786E\u8BA4\uFF0C\u4E0D\u91CA\u653E\u79DF\u7EA6");
        if (options.requireHandoffIdentity && old.phase === "held") throw paused("\u771F\u5B9E\u8D44\u6E90\u5FC5\u987B\u5148\u5B8C\u6210 FIFO \u5C4F\u969C");
        let status = await occupied(l);
        if (status.current !== void 0) {
          if (old.phase === "released") throw paused("\u5DF2\u91CA\u653E\u79DF\u7EA6\u91CD\u65B0\u51FA\u73B0");
          await live(l);
        }
        if (old.phase === "held" || status.current !== void 0) await proveTerminal();
        status = await occupied(l);
        check();
        if (status.current !== void 0) {
          if (old.phase === "released") throw paused("\u5DF2\u91CA\u653E\u79DF\u7EA6\u91CD\u65B0\u51FA\u73B0");
          const current = await live(l);
          check();
          save(current, "release-intent");
          let deletionError;
          try {
            await options.io.deleteLease(current);
          } catch (e) {
            deletionError = e;
          }
          const after = await occupied(l);
          if (after.current !== void 0) throw paused(deletionError ? "Hive \u91CA\u653E\u8BF7\u6C42\u5931\u8D25\u6216\u672A\u786E\u8BA4" : "Hive \u91CA\u653E\u672A\u786E\u8BA4");
        }
        finalizeReleased(l, check);
      });
    },
    /** Reconcile only durable release-intent after a proved dead owner and
     * authoritative absence of the original lease. Never send DELETE or
     * unload, and never modify another caller's receipt. */
    async reconcileAbsentReleaseIntents(ownerAlive) {
      return locked(async (check) => {
        let count = 0;
        for (const name of readdirSync(journal)) {
          if (!name.endsWith(".json") || !idPattern.test(name.slice(0, -5))) continue;
          const v = privateRead(join(journal, name));
          if (!record(v) || v.version !== 1 || v.phase !== "release-intent" || !record(v.lease) || !record(v.lease.metadata)) continue;
          if (v.lease.metadata.caller !== options.caller) continue;
          const l = own(v.lease);
          if (name !== l.id + ".json" || readRecovery(l)?.phase !== "release-intent") throw paused("\u65E7\u91CA\u653E\u8BB0\u5F55\u8EAB\u4EFD\u65E0\u6548");
          if (await ownerAlive(l.metadata)) continue;
          if ((await occupied(l)).current !== void 0) continue;
          if (await ownerAlive(l.metadata)) continue;
          if ((await occupied(l)).current !== void 0) continue;
          finalizeReleased(l, check);
          count++;
        }
        return count;
      });
    },
    async recovery(lease) {
      const l = own(lease);
      return locked(async () => readRecovery(l));
    }
  };
}
function verifiedHandoffLocked(file, journal, identity, check) {
  const expected = drainIdentity(identity);
  if (privateRead(file) !== void 0) return false;
  privateStat(lstatSync(journal), "directory");
  if (realpathSync(journal) !== journal) return false;
  for (const caller of ["canvas-lab", "strata-caller"]) if (privateRead(join(journal, "acquire-" + caller + ".json")) !== void 0) return false;
  const proof = privateRead(join(journal, "graphics-handoff.json"));
  if (!record(proof) || proof.version !== 1 || !["initial-unloaded", "unloaded"].includes(String(proof.state)) || !sameDrain(expected, drainIdentity(proof.identity))) return false;
  for (const name of readdirSync(journal)) {
    if (name === "graphics-handoff.json") continue;
    if (!name.endsWith(".json") || !idPattern.test(name.slice(0, -5))) return false;
    const r2 = privateRead(join(journal, name));
    if (!record(r2) || r2.version !== 1 || r2.phase !== "released" || !record(r2.lease) || !record(r2.lease.metadata)) return false;
    const l2 = readLeaseIdentity(r2.lease, r2.lease.metadata.caller);
    if (name !== l2.id + ".json") return false;
  }
  if (proof.state === "initial-unloaded") {
    check();
    return true;
  }
  if (proof.state !== "unloaded" || !record(proof.lease) || !record(proof.lease.metadata)) return false;
  const l = readLeaseIdentity(proof.lease, proof.lease.metadata.caller);
  const r = privateRead(join(journal, l.id + ".json"));
  check();
  return record(r) && r.version === 1 && r.phase === "released" && sameLeaseIdentity(l, readLeaseIdentity(r.lease, l.metadata.caller));
}
async function verifyStrataGraphicsHandoff(options) {
  const file = resolve(options.leaseFile), journal = file + ".recovery";
  try {
    return await withStrataLeaseLock(file, async (check) => verifiedHandoffLocked(file, journal, options.identity, check));
  } catch {
    return false;
  }
}
async function establishInitialStrataHandoff(options) {
  const file = resolve(options.leaseFile), journal = file + ".recovery";
  return withStrataLeaseLock(file, async (check) => {
    privateDirectory(journal);
    if (privateRead(file) !== void 0 || readdirSync(journal).length !== 0) throw paused("\u65E7\u8D44\u6E90\u8BC1\u636E\u4ECD\u5B58\u5728\uFF0C\u4E0D\u80FD\u521D\u59CB\u5316");
    const identity = drainIdentity(await options.verifyFreshStart());
    await options.assertEmptyHiveAndGpu();
    const after = drainIdentity(await options.verifyFreshStart());
    if (!sameDrain(identity, after)) throw paused("\u521D\u59CB\u63A7\u5236\u5B9E\u4F8B\u53D8\u5316");
    check();
    privateWrite(join(journal, "graphics-handoff.json"), { version: 1, state: "initial-unloaded", identity });
    return identity;
  });
}
async function archiveStoppedStrataEpoch(options) {
  const file = resolve(options.leaseFile), journal = file + ".recovery", old = drainIdentity(options.previous);
  return withStrataLeaseLock(file, async (check) => {
    privateStat(lstatSync(journal), "directory");
    if (realpathSync(journal) !== journal) throw paused("\u6062\u590D\u76EE\u5F55\u8EAB\u4EFD\u65E0\u6548");
    const names = readdirSync(journal), owned = [];
    if (!names.length) throw paused("\u6CA1\u6709\u5F85\u5C01\u5B58\u65E7\u8FD0\u884C\u8BB0\u5F55");
    for (const name of names) {
      const temp = /^(.+\.json)\.([0-9a-f-]{36})\.tmp$/.exec(name);
      if (temp && idPattern.test(temp[2]) && (["graphics-handoff.json", "acquire-canvas-lab.json", "acquire-strata-caller.json", "offline-recovery.json"].includes(temp[1]) || idPattern.test(temp[1].slice(0, -5)))) {
        privateStat(lstatSync(join(journal, name)), "file");
        continue;
      }
      if (name.startsWith("acquire-")) throw paused("\u672A\u786E\u8BA4\u83B7\u53D6\u8BF7\u6C42\u5FC5\u987B\u5148\u7531 Hive \u5BF9\u8D26\uFF0C\u7981\u6B62\u5C01\u5B58");
      const v = privateRead(join(journal, name));
      if (name === "graphics-handoff.json") {
        if (!record(v) || v.version !== 1 || !["blocked", "unloaded", "initial-unloaded"].includes(String(v.state))) throw paused("\u65E7\u4EA4\u63A5\u8BB0\u5F55\u65E0\u6548");
        if (v.state !== "blocked" && !sameDrain(old, drainIdentity(v.identity))) throw paused("\u65E7\u4EA4\u63A5\u5B9E\u4F8B\u4E0D\u5339\u914D");
        continue;
      }
      if (!idPattern.test(name.slice(0, -5)) || !name.endsWith(".json") || !record(v) || v.version !== 1 || !["held", "draining", "barrier-intent", "drained", "release-intent", "released"].includes(String(v.phase)) || !record(v.lease) || !record(v.lease.metadata)) throw paused("\u672A\u77E5\u6062\u590D\u8BB0\u5F55\uFF0C\u7981\u6B62\u5C01\u5B58");
      const l = readLeaseIdentity(v.lease, v.lease.metadata.caller);
      if (name !== l.id + ".json") throw paused("\u6062\u590D\u8BB0\u5F55\u8EAB\u4EFD\u4E0D\u5339\u914D");
      owned.push(l);
    }
    const raw = privateRead(file), p = raw === void 0 ? void 0 : hookReceipt(raw);
    if (p && !owned.some((l) => l.id === p.id && l.owner === p.owner)) throw paused("\u5B58\u5728\u672A\u77E5 Hook \u51ED\u636E\uFF0C\u7981\u6B62\u5C01\u5B58");
    const boundary = async () => {
      await options.verifyOldRuntimeStopped();
      for (const l of owned) if (await options.ownerAlive(l.metadata)) throw paused("\u65E7\u79DF\u7EA6\u6240\u6709\u8005\u4ECD\u5728\u8FD0\u884C");
      const fresh2 = drainIdentity(await options.verifyFreshStart());
      if (old.invocation === fresh2.invocation || old.bootId === fresh2.bootId && old.pid === fresh2.pid && old.pidStartTime === fresh2.pidStartTime) throw paused("\u6CA1\u6709\u786E\u8BA4\u4E0D\u540C\u7684\u63A7\u5236\u5B9E\u4F8B");
      await options.assertEmptyHiveAndGpu();
      return fresh2;
    };
    const fresh = await boundary();
    check();
    const archive = journal + "-archive-" + randomUUID();
    privateWrite(join(journal, "offline-recovery.json"), { version: 1, previous: old, next: fresh });
    if (p) {
      renameSync(file, join(journal, "archived-hook-receipt.json"));
      syncDir(dirname(file));
      syncDir(journal);
    }
    renameSync(journal, archive);
    syncDir(dirname(journal));
    privateDirectory(journal);
    const after = await boundary();
    if (!sameDrain(fresh, after)) throw paused("\u5C01\u5B58\u540E\u8FD0\u884C\u8FB9\u754C\u53D1\u751F\u53D8\u5316");
    check();
    privateWrite(join(journal, "graphics-handoff.json"), { version: 1, state: "initial-unloaded", identity: fresh });
    return { archive, identity: fresh };
  });
}

// packages/server/src/models/strata-lifecycle.ts
var paused2 = (message) => new ModelExecutionError("MODEL_TASK_PAUSED", message);
var busyError = () => new ModelExecutionError("MODEL_BUSY", "Strata \u672C\u5730 GPU \u5206\u6790\u4EFB\u52A1\u6B63\u5728\u6267\u884C");
var StrataLoadedStateChanged = class extends ModelExecutionError {
  constructor() {
    super("MODEL_TASK_PAUSED", "Strata \u6700\u7EC8\u52A0\u8F7D\u72B6\u6001\u4E0E\u5F53\u524D\u64CD\u4F5C\u4E0D\u7B26");
  }
};
var StrataLoadNotDispatched = class extends Error {
  constructor(reason) {
    super(reason instanceof Error ? reason.message : "Strata \u52A0\u8F7D\u8BF7\u6C42\u672A\u53D1\u9001", { cause: reason });
    this.reason = reason;
  }
  reason;
};
async function linuxProcessIdentity(pid) {
  if (!Number.isSafeInteger(pid) || pid <= 0) throw paused2("\u8FDB\u7A0B\u8EAB\u4EFD\u65E0\u6548");
  const bootId = (await readFile("/proc/sys/kernel/random/boot_id", "utf8")).trim();
  if (!/^[a-f0-9-]{36}$/i.test(bootId)) throw paused2("\u542F\u52A8\u8EAB\u4EFD\u65E0\u6CD5\u786E\u8BA4");
  let raw;
  try {
    raw = await readFile("/proc/" + pid + "/stat", "utf8");
  } catch (e) {
    if (e.code === "ENOENT" || e.code === "ESRCH") return void 0;
    throw e;
  }
  const close = raw.lastIndexOf(")"), fields = raw.slice(close + 1).trim().split(/\s+/);
  if (close < 0 || !/^\d+$/.test(fields[19] ?? "")) throw paused2("\u8FDB\u7A0B\u542F\u52A8\u65F6\u95F4\u65E0\u6CD5\u786E\u8BA4");
  return { pid, bootId, pidStartTime: fields[19] };
}
async function linuxOwnerAlive(identity) {
  const current = await linuxProcessIdentity(identity.pid);
  return !!current && current.bootId === identity.bootId && current.pidStartTime === identity.pidStartTime;
}
function verifyHealth(v, model) {
  if (v?.status !== "ok" || v.service !== "strata" || v.model !== model || typeof v.loaded !== "boolean") throw paused2("Strata \u5065\u5EB7\u6216\u6A21\u578B\u8EAB\u4EFD\u65E0\u6CD5\u786E\u8BA4");
  return v;
}
var sameProcess = (a, b) => a.pid === b.pid && a.bootId === b.bootId && a.pidStartTime === b.pidStartTime;
function createStrataExecutionGate(io, options) {
  const { caller, model, protocol } = options;
  const ttl = options.ttlMs ?? 12e5, interval = options.heartbeatMs ?? 3e4, uuid = options.uuid ?? randomUUID2, now = options.now ?? Date.now;
  if (!Number.isFinite(ttl) || !Number.isFinite(interval) || interval <= 0 || ttl <= interval) throw paused2("\u79DF\u7EA6\u7EED\u671F\u95F4\u9694\u65E0\u6548");
  let lease, busy = false, closed = false, fault, quarantine = false, loadAttempted = false;
  let abort, timer, renewing, active;
  let deadlineTimer, renewalAbort, custodyExpired = false;
  const health = async () => verifyHealth(await io.health(), model);
  const markFault = (e) => {
    fault = e ?? paused2("\u8D44\u6E90\u72B6\u6001\u672A\u77E5");
    abort?.abort(fault);
  };
  const live = async (l, signal) => {
    const result = await protocol.check(l, signal);
    if (!sameLeaseIdentity(l, result) || Date.parse(result.expiresAt) <= now()) throw paused2("\u81EA\u6709\u79DF\u7EA6\u5931\u6548");
    return result;
  };
  const clearDeadline = () => {
    if (deadlineTimer) clearTimeout(deadlineTimer);
    deadlineTimer = void 0;
  };
  const expire = () => {
    if (custodyExpired || !lease) return;
    custodyExpired = true;
    clearDeadline();
    const e = paused2("Strata \u6700\u540E\u786E\u8BA4\u7684\u79DF\u7EA6\u6709\u6548\u671F\u5DF2\u5230");
    renewalAbort?.abort(e);
    markFault(e);
  };
  const armDeadline = () => {
    clearDeadline();
    if (!lease || custodyExpired) return;
    const remaining = Date.parse(lease.expiresAt) - now();
    if (remaining <= 0) {
      expire();
      return;
    }
    deadlineTimer = setTimeout(armDeadline, Math.min(remaining, 2147483647));
    deadlineTimer.unref?.();
  };
  const startHeartbeat = () => {
    if (!lease || custodyExpired) return;
    armDeadline();
    if (timer || custodyExpired) return;
    timer = setInterval(() => {
      if (renewing || !lease || custodyExpired) return;
      const current = lease, confirmedExpiry = Date.parse(current.expiresAt);
      if (now() >= confirmedExpiry) {
        expire();
        return;
      }
      const controller = new AbortController();
      renewalAbort = controller;
      const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(35e3)]);
      renewing = (async () => {
        const next = await protocol.renew(current, signal);
        if (custodyExpired || now() >= confirmedExpiry) {
          expire();
          return;
        }
        if (!sameLeaseIdentity(current, next) || Date.parse(next.expiresAt) <= now()) throw paused2("\u7EED\u79DF\u8EAB\u4EFD\u65E0\u6548");
        if (lease && sameLeaseIdentity(lease, current)) {
          lease = next;
          armDeadline();
        }
      })().catch((e) => {
        if (!custodyExpired) markFault(e);
      }).finally(() => {
        renewing = void 0;
        renewalAbort = void 0;
      });
    }, interval);
    timer.unref?.();
  };
  const stopHeartbeat = async () => {
    if (timer) clearInterval(timer);
    timer = void 0;
    await renewing;
  };
  const terminal = async () => {
    if ((await health()).loaded) throw paused2("Strata \u6A21\u578B\u4ECD\u52A0\u8F7D");
    await io.assertBackendIdle();
    await io.assertNoStrataGpuProcess();
  };
  const clean = async () => {
    if (!lease) return;
    const l = lease;
    const r = await protocol.recovery(l);
    if (!r) throw paused2("\u7F3A\u5C11\u81EA\u6709\u6062\u590D\u8BB0\u5F55");
    if (io.drain && (r.phase === "held" || r.phase === "draining")) {
      const h = await health();
      if (h.loaded) {
        if (quarantine || !loadAttempted) {
          quarantine = true;
          throw paused2("\u52A0\u8F7D\u6A21\u578B\u5F52\u5C5E\u672A\u77E5\uFF0C\u4E0D\u81EA\u52A8\u5378\u8F7D");
        }
        await io.assertStrataGpuOnly();
      }
      const identity = await io.drain.identity();
      await protocol.fenceAndConfirm(l, identity, () => io.drain.barrier(identity));
      await terminal();
    } else if (r.phase === "held") {
      const h = await health();
      if (h.loaded) {
        if (quarantine || !loadAttempted) {
          quarantine = true;
          throw paused2("\u52A0\u8F7D\u6A21\u578B\u5F52\u5C5E\u672A\u77E5\uFF0C\u4E0D\u81EA\u52A8\u5378\u8F7D");
        }
        await live(l);
        await io.assertBackendIdle();
        await io.assertStrataGpuOnly();
        await live(l);
        await io.unload();
      }
      await terminal();
    }
    await stopHeartbeat();
    try {
      await protocol.release(l, terminal);
      clearDeadline();
      lease = void 0;
      fault = void 0;
      quarantine = false;
      loadAttempted = false;
      custodyExpired = false;
    } catch (e) {
      startHeartbeat();
      throw e;
    }
  };
  const state = () => ({ state: busy ? "busy" : fault || quarantine ? "faulted" : lease ? "resident" : "idle", ...lease ? { leaseId: lease.id } : {} });
  const status = async () => {
    if (!busy && lease && !fault) {
      const checked = lease;
      try {
        await live(checked);
      } catch (e) {
        if (!busy && lease && sameLeaseIdentity(lease, checked)) markFault(e);
      }
    }
    return state();
  };
  const inspectStatus = async (signal) => {
    signal.throwIfAborted();
    const before = state(), held = lease;
    if (before.state !== "resident" || !held) return before;
    try {
      await live(held, signal);
    } catch {
      signal.throwIfAborted();
      return { state: "faulted" };
    }
    signal.throwIfAborted();
    if (!lease || !sameLeaseIdentity(held, lease) || state().state !== "resident") return { state: "faulted" };
    return state();
  };
  const recoverPendingOwn = async () => {
    const pending = await protocol.pendingAcquire();
    if (!pending) return;
    const me = await io.processIdentity();
    if (!sameProcess(me, pending.metadata)) throw paused2("\u672A\u786E\u8BA4\u65E7\u8FDB\u7A0B\u83B7\u53D6\u610F\u56FE\uFF0C\u9700\u72EC\u7ACB\u6062\u590D");
    const resolved = await protocol.recoverAcquire(async (r) => sameProcess(me, r.metadata));
    if (resolved) {
      lease = resolved;
      startHeartbeat();
    }
  };
  const release = async (expectedLeaseId) => {
    if (busy) throw busyError();
    if (expectedLeaseId !== void 0 && lease?.id !== expectedLeaseId) throw new ModelExecutionError("MODEL_TASK_CONFLICT", "Strata \u79DF\u7EA6\u5DF2\u53D8\u5316\uFF0C\u8BF7\u5237\u65B0\u72B6\u6001");
    busy = true;
    try {
      if (!lease) await recoverPendingOwn();
      await clean();
      if (!lease) fault = void 0;
    } catch (e) {
      markFault(e);
      throw e;
    } finally {
      busy = false;
    }
  };
  const reconcileIdle = async () => {
    if (busy || !lease) return false;
    busy = true;
    try {
      if ((await health()).loaded) return false;
      loadAttempted = false;
      if (!io.drain) await terminal();
      await clean();
      return true;
    } catch (e) {
      markFault(e);
      throw e;
    } finally {
      busy = false;
    }
  };
  const executeRun = async (run, signal, execute) => {
    if (run.role !== "script" && run.role !== "entity") throw new ModelExecutionError("MODEL_UNAVAILABLE", "Strata \u4EC5\u5141\u8BB8\u5267\u672C\u4E0E\u5B9E\u4F53\u5206\u6790 Agent \u4F7F\u7528");
    if (closed) throw paused2("Strata \u751F\u547D\u5468\u671F\u5DF2\u5173\u95ED");
    if (busy) throw busyError();
    if (lease && Date.parse(lease.expiresAt) <= now()) expire();
    if (fault || quarantine || custodyExpired) throw paused2("Strata \u8D44\u6E90\u72B6\u6001\u5F02\u5E38\uFF0C\u8BF7\u5148\u786E\u8BA4\u91CA\u653E");
    busy = true;
    abort = new AbortController();
    const combined = AbortSignal.any([signal, abort.signal]);
    let success = false;
    try {
      combined.throwIfAborted();
      const initial = await health();
      const hadLease = !!lease;
      if (hadLease && !initial.loaded) loadAttempted = false;
      if (!lease) {
        if (initial.loaded) throw busyError();
        const identity = await io.processIdentity();
        const request = { owner: "canvas-lab-strata-" + run.role + "-" + (caller === "strata-caller" ? "dcr-caller-" : "") + uuid(), resources: ["gpu:0"], metadata: { caller, serviceId: "strata-qwen4", ...identity } };
        try {
          lease = await protocol.acquire(request, () => io.acquire(request, ttl), combined);
        } catch (e) {
          try {
            if (await protocol.pendingAcquire()) markFault(e);
          } catch (x) {
            markFault(x);
          }
          throw e;
        }
        startHeartbeat();
      }
      await live(lease);
      combined.throwIfAborted();
      const current = await health();
      if (current.loaded && (!hadLease || !loadAttempted)) {
        quarantine = true;
        throw paused2("\u83B7\u53D6\u79DF\u7EA6\u540E\u53D1\u73B0\u672A\u77E5\u5DF2\u52A0\u8F7D\u6A21\u578B");
      }
      if (!current.loaded) {
        loadAttempted = false;
        const loadPermit = await io.waitMemory?.(combined);
        combined.throwIfAborted();
        await io.assertBackendIdle();
        await io.assertNoStrataGpuProcess();
        await io.assertGpuIdle();
        await live(lease);
        combined.throwIfAborted();
        if ((await health()).loaded) {
          quarantine = true;
          throw paused2("\u52A0\u8F7D\u524D\u6A21\u578B\u72B6\u6001\u5DF2\u53D8\u5316");
        }
        await live(lease);
        combined.throwIfAborted();
        loadPermit?.();
        loadAttempted = true;
        try {
          await io.load(combined, loadPermit);
        } catch (error) {
          if (error instanceof StrataLoadNotDispatched) {
            loadAttempted = false;
            if (error.reason instanceof StrataLoadedStateChanged) quarantine = true;
            throw error.reason;
          }
          if (error instanceof StrataLoadedStateChanged) {
            loadAttempted = false;
            quarantine = true;
          }
          throw error;
        }
      }
      const runPermit = await io.waitMemory?.(combined);
      combined.throwIfAborted();
      if (!(await health()).loaded) {
        quarantine = true;
        throw new StrataLoadedStateChanged();
      }
      await io.assertStrataGpuOnly();
      await io.assertBackendIdle();
      await live(lease);
      combined.throwIfAborted();
      runPermit?.();
      let dispatchOpen = true, sending = false;
      const dispatch = async (send, requestSignal, verify) => {
        const s = requestSignal ? AbortSignal.any([combined, requestSignal]) : combined;
        s.throwIfAborted();
        if (!dispatchOpen || sending || !lease || fault || quarantine || custodyExpired) throw paused2("Strata \u8BF7\u6C42\u4E0D\u5177\u5907\u6267\u884C\u6743\u9650");
        const held = lease;
        sending = true;
        try {
          const permit = await io.waitMemory?.(s);
          s.throwIfAborted();
          if (!(await health()).loaded) {
            quarantine = true;
            throw new StrataLoadedStateChanged();
          }
          await io.assertStrataGpuOnly();
          await io.assertBackendIdle();
          try {
            await io.assertDispatchProfile?.(s);
          } catch (error) {
            if (error instanceof StrataLoadedStateChanged) quarantine = true;
            throw error;
          }
          await verify?.();
          await live(held, s);
          s.throwIfAborted();
          if (!dispatchOpen || !lease || !sameLeaseIdentity(held, lease) || fault || quarantine || custodyExpired || Date.parse(lease.expiresAt) <= now()) throw paused2("Strata \u8BF7\u6C42\u79DF\u7EA6\u672A\u786E\u8BA4");
          permit?.();
          return await send();
        } finally {
          sending = false;
        }
      };
      let result;
      try {
        result = await execute(combined, dispatch);
      } finally {
        dispatchOpen = false;
      }
      if (lease && Date.parse(lease.expiresAt) <= now()) expire();
      combined.throwIfAborted();
      success = true;
      return result;
    } finally {
      try {
        if (!(options.resident && success) && lease && !quarantine) {
          try {
            await clean();
          } catch (e) {
            markFault(e);
          }
        }
      } finally {
        abort = void 0;
        busy = false;
      }
    }
  };
  const gate = (run, signal, execute) => {
    if (busy) return Promise.reject(busyError());
    const work = executeRun(run, signal, execute);
    active = work;
    void work.finally(() => {
      if (active === work) active = void 0;
    }).catch(() => {
    });
    return work;
  };
  const close = async () => {
    closed = true;
    abort?.abort(paused2("Strata \u751F\u547D\u5468\u671F\u6B63\u5728\u5173\u95ED"));
    await active?.catch(() => {
    });
    await release();
  };
  return Object.assign(gate, { state, status, inspectStatus, release, reconcileIdle, close });
}
async function recoverStaleStrataLeases(io, options) {
  const { caller, model, protocol } = options;
  const terminal = async () => {
    if (verifyHealth(await io.health(), model).loaded) throw paused2("\u65E7 Strata \u6A21\u578B\u4ECD\u52A0\u8F7D\uFF0C\u62D2\u7EDD\u6062\u590D");
    await io.assertBackendIdle();
    await io.assertNoStrataGpuProcess();
  };
  const finishDead = async (l2) => {
    if (await io.ownerAlive(l2.metadata)) throw paused2("\u6240\u6709\u8005\u4ECD\u6D3B\u8DC3");
    if (io.drain) {
      const r = await protocol.recovery(l2);
      if (!r) throw paused2("\u7F3A\u5C11\u65E7\u79DF\u7EA6\u79C1\u6709\u6062\u590D\u8BC1\u636E");
      if (r.phase === "held" || r.phase === "draining") {
        if (verifyHealth(await io.health(), model).loaded) throw paused2("\u65E7 Strata \u6A21\u578B\u4ECD\u52A0\u8F7D\uFF0C\u62D2\u7EDD\u6062\u590D");
        const identity = await io.drain.identity();
        await protocol.fenceAndConfirm(l2, identity, async () => {
          if (await io.ownerAlive(l2.metadata)) throw paused2("\u6240\u6709\u8005\u4ECD\u6D3B\u8DC3");
          return io.drain.barrier(identity);
        });
      }
    }
    await protocol.release(l2, async () => {
      if (await io.ownerAlive(l2.metadata)) throw paused2("\u6240\u6709\u8005\u4ECD\u6D3B\u8DC3");
      await terminal();
    });
  };
  const reconciled = await protocol.reconcileAbsentReleaseIntents((m) => io.ownerAlive(m));
  const pending = await protocol.pendingAcquire();
  if (pending) {
    if (await io.ownerAlive(pending.metadata)) return reconciled;
    const resolved = await protocol.recoverAcquire(async (r) => !await io.ownerAlive(r.metadata));
    if (resolved) {
      await finishDead(resolved);
      return reconciled + 1;
    }
  }
  const all = await io.listLeases();
  const gpu2 = all.filter((v) => v && typeof v === "object" && Array.isArray(v.resources) && v.resources.some((r) => r === "gpu:0" || r === "gpu:exclusive"));
  if (gpu2.length !== 1) return reconciled;
  const raw = gpu2[0];
  if (raw.metadata?.caller !== caller) return reconciled;
  const l = readLeaseIdentity(raw, caller);
  if (await io.ownerAlive(l.metadata)) return reconciled;
  if (!await protocol.recovery(l)) throw paused2("\u7F3A\u5C11\u65E7\u79DF\u7EA6\u79C1\u6709\u6062\u590D\u8BC1\u636E");
  await finishDead(l);
  return reconciled + 1;
}

// comfyui-gateway/src/gpu-admission.js
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { readFile as readFile2 } from "node:fs/promises";
var exec = promisify(execFile);
var gpu = "GPU-96dab581-460c-8495-1f64-3edb36b3af91";
var units = { strata: { name: "strata-qwen4-512k.service", port: 8083 }, comfy: { name: "comfyui.service", port: 8188 }, tela: { name: "canvas-lab-tela.service", port: 18765 } };
var deny = () => Object.assign(Error("GPU service or execution state not verified"), { code: "hive_gpu_admission_unverified" });
var record2 = (v) => v && typeof v === "object" && !Array.isArray(v);
var positive = (v) => typeof v === "string" && /^\d+$/.test(v) && Number.isSafeInteger(Number(v)) && Number(v) > 0;
var groupMember = (actual, expected) => actual === expected || actual.startsWith(expected + "/");
function parseGpuPids(raw) {
  const lines = String(raw).trim().split(/\r?\n/).map((s) => s.trim()).filter(Boolean);
  if (lines.some((s) => !positive(s))) throw deny();
  return [...new Set(lines.map(Number))].sort((a, b) => a - b);
}
function parseFields(raw) {
  const fields = {};
  for (const line of String(raw).trim().split("\n")) {
    const i = line.indexOf("=");
    if (i < 1) throw deny();
    const key = line.slice(0, i);
    if (Object.hasOwn(fields, key)) throw deny();
    fields[key] = line.slice(i + 1);
  }
  return fields;
}
var same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
function createGpuAdmissionProbe({
  execute = exec,
  readText = (p) => readFile2(p, "utf8"),
  request = fetch,
  // A healthy unloaded server is necessary but not sufficient when a previous
  // control request may still be in flight. Explicit attestation is required.
  verifyStrataTransitionIdle = async () => false
} = {}) {
  const command = async (file, args) => String((await execute(file, args, { timeout: 5e3, encoding: "utf8" })).stdout).trim();
  async function processIdentity(pid) {
    if (!positive(String(pid))) throw deny();
    const [raw, cgroup, boot] = await Promise.all([readText("/proc/" + pid + "/stat"), readText("/proc/" + pid + "/cgroup"), readText("/proc/sys/kernel/random/boot_id")]);
    const close = raw.lastIndexOf(")"), start = raw.slice(close + 1).trim().split(/\s+/)[19];
    const groups = String(cgroup).trim().split("\n").filter((s) => s.startsWith("0::")).map((s) => s.slice(3));
    if (close < 0 || raw.slice(0, raw.indexOf(" ")) !== String(pid) || !/^\d+$/.test(start ?? "") || groups.length !== 1 || !groups[0].startsWith("/") || !/^[a-f0-9-]{36}$/i.test(boot.trim())) throw deny();
    return { pid: Number(pid), start, boot: boot.trim(), group: groups[0] };
  }
  async function unit(key) {
    const spec = units[key];
    if (!spec) throw deny();
    const f = parseFields(await command("/usr/bin/systemctl", ["--user", "show", spec.name, "-p", "ActiveState", "-p", "MainPID", "-p", "ControlGroup", "-p", "InvocationID"]));
    const sockets = await command("/usr/bin/ss", ["-H", "-ltnp", "sport", "=", ":" + spec.port]);
    if (["inactive", "failed"].includes(f.ActiveState) && f.MainPID === "0" && !sockets && !f.ControlGroup) return { state: "stopped" };
    if (f.ActiveState !== "active" || !positive(f.MainPID) || !f.ControlGroup?.startsWith("/") || !/^[a-f0-9]{32}$/i.test(f.InvocationID) || !sockets) throw deny();
    const pids = [...new Set([...sockets.matchAll(/pid=(\d+)/g)].map((m) => m[1]))];
    if (pids.length !== 1 || sockets.split("\n").some((s) => !s.includes("pid=" + pids[0] + ","))) throw deny();
    const main = await processIdentity(Number(f.MainPID)), listener = await processIdentity(Number(pids[0]));
    if (!groupMember(main.group, f.ControlGroup) || !groupMember(listener.group, f.ControlGroup)) throw deny();
    return { state: "running", invocation: f.InvocationID, group: f.ControlGroup, main, listener };
  }
  async function gpuProcesses() {
    const pids = parseGpuPids(await command("/usr/lib/wsl/lib/nvidia-smi", ["-i", gpu, "--query-compute-apps=pid", "--format=csv,noheader,nounits"]));
    return Promise.all(pids.map(processIdentity));
  }
  async function get(url) {
    const r = await request(url, { redirect: "error", signal: AbortSignal.timeout(3e3) });
    if (!r.ok) throw deny();
    return r.json();
  }
  async function observe(target, allowed) {
    const strata2 = await unit("strata"), other = await unit(target === "tela" ? "comfy" : "tela");
    const permitted = allowed ? await unit(allowed) : void 0;
    if (other.state !== "stopped" && allowed !== (target === "tela" ? "comfy" : "tela")) throw deny();
    const processes = await gpuProcesses();
    if (processes.length && (!permitted || permitted.state !== "running" || processes.some((p) => !groupMember(p.group, permitted.group)))) throw deny();
    if (strata2.state === "running") {
      const h = await get("http://127.0.0.1:8083/health");
      if (!record2(h) || h.status !== "ok" || h.service !== "strata" || typeof h.model !== "string" || !h.model || h.loaded !== false) throw deny();
      if (await verifyStrataTransitionIdle(strata2, h) !== true) throw deny();
    }
    const again = await unit("strata"), otherAgain = await unit(target === "tela" ? "comfy" : "tela");
    const permittedAgain = allowed ? await unit(allowed) : void 0;
    if (!same(strata2, again) || !same(other, otherAgain) || !same(permitted, permittedAgain) || !same(processes, await gpuProcesses())) throw deny();
    return true;
  }
  return {
    // Before stopComfy: a known Comfy invocation may have resident weights.
    // After stop, require no GPU processes. For a render/submit, only the
    // respective bound graphics service may own GPU processes.
    assertGraphics: async (target, allowed) => {
      if (!["comfy", "tela"].includes(target) || !(allowed === void 0 || allowed === target || target === "tela" && allowed === "comfy")) throw deny();
      return observe(target, allowed);
    },
    async assertStrataAdmission() {
      const strata2 = await unit("strata"), comfy = await unit("comfy"), tela = await unit("tela");
      if (strata2.state !== "running" || tela.state !== "stopped" || (await gpuProcesses()).length) throw deny();
      if (comfy.state === "running") {
        const queue = await get("http://127.0.0.1:8188/queue");
        if (!Array.isArray(queue?.queue_running) || !Array.isArray(queue?.queue_pending) || queue.queue_running.length || queue.queue_pending.length) throw deny();
      }
      if (!same(strata2, await unit("strata")) || !same(comfy, await unit("comfy")) || !same(tela, await unit("tela")) || (await gpuProcesses()).length) throw deny();
    },
    async assertStrataGpuOnly() {
      const s = await unit("strata"), p = await gpuProcesses();
      if (s.state !== "running" || !p.length || p.some((v) => !groupMember(v.group, s.group))) throw deny();
      if (!same(s, await unit("strata")) || !same(p, await gpuProcesses())) throw deny();
    },
    async assertGpuIdle() {
      if ((await gpuProcesses()).length) throw deny();
    },
    // No /health requirement for cleanup. Unknown processes are never treated as idle.
    async assertNoStrataGpuProcess() {
      const s = await unit("strata"), p = await gpuProcesses();
      if (p.length) throw deny();
      if (!same(s, await unit("strata")) || !same(p, await gpuProcesses())) throw deny();
    },
    unit,
    gpuProcesses
  };
}

// packages/server/src/models/strata-runtime-contract.ts
var paused3 = () => new ModelExecutionError("MODEL_TASK_PAUSED", "Strata \u65B0\u7248\u8D44\u6E90\u534F\u8BAE\u672A\u6FC0\u6D3B\u6216\u8FD0\u884C\u5951\u7EA6\u5DF2\u53D8\u5316");
var hex = (s, n) => typeof s === "string" && s.length === n && /^[0-9a-f]+$/.test(s);
var digest = (data) => createHash("sha256").update(data).digest("hex");
var units2 = ["strata-qwen4-512k.service", "strata-caller.service", "canvas-lab-web.service"];
var fixedUnits = [units2[0], units2[2]];
var roles = ["controller", "profile", "hook", "piBundle", "canvasEntry", "piEntry", "piController"];
var validInstance = (i) => i && hex(i.invocation, 32) && Number.isSafeInteger(i.pid) && i.pid > 0 && typeof i.bootId === "string" && /^[0-9a-f-]{36}$/i.test(i.bootId) && /^\d+$/.test(i.pidStartTime) && hex(i.cmdlineSha256, 64);
var sameInstance = (a, b) => a.invocation === b.invocation && a.pid === b.pid && a.bootId === b.bootId && a.pidStartTime === b.pidStartTime && a.cmdlineSha256 === b.cmdlineSha256;
var obj = (x) => !!x && typeof x === "object" && !Array.isArray(x);
function createStrataRuntimeContract(receipt, io) {
  if (!receipt || receipt.version !== 2 || receipt.protocol !== "fenced-fifo-v1" || !hex(receipt.release, 40) || typeof receipt.model !== "string" || !receipt.model) throw paused3();
  const r = structuredClone(receipt);
  for (const unit of fixedUnits) if (!validInstance(r.instances?.[unit])) throw paused3();
  if (!hex(r.piLaunch?.unitSha256, 64) || !hex(r.piLaunch?.cmdlineSha256, 64)) throw paused3();
  for (const role of roles) {
    const a = r.artifacts?.[role];
    if (!a || !isAbsolute(a.path) || !hex(a.sha256, 64)) throw paused3();
  }
  if (new Set(roles.map((k) => r.artifacts[k].path)).size !== roles.length) throw paused3();
  const contractSha256 = digest(JSON.stringify({ protocol: r.protocol, release: r.release, model: r.model, instances: fixedUnits.map((k) => [k, r.instances[k]]), piLaunch: r.piLaunch, artifacts: roles.map((k) => [k, r.artifacts[k]]) }));
  async function verifyInstances() {
    for (const unit of fixedUnits) if (!sameInstance(r.instances[unit], await io.instance(unit))) throw paused3();
    const pi = await io.piLaunch();
    if (!pi || pi.unitSha256 !== r.piLaunch.unitSha256) throw paused3();
    if (pi.state === "running") {
      if (!validInstance(pi.instance) || pi.instance.cmdlineSha256 !== r.piLaunch.cmdlineSha256 || pi.instance.bootId !== r.instances[units2[0]].bootId) throw paused3();
    } else if (pi.state !== "stopped") throw paused3();
  }
  async function identity() {
    await verifyInstances();
    const bytes = await Promise.all(roles.map(async (role) => {
      const a = r.artifacts[role], data = await io.artifact(a.path);
      if (digest(data) !== a.sha256) throw paused3();
      return data;
    }));
    const config = JSON.parse(bytes[1].toString("utf8"));
    if (!obj(config) || config.arch !== "qwen4exp_q4_lite" || config.lazy_load !== true || config.before_load_strict !== true || config.before_load_ignore_failure === true || !Array.isArray(config.before_load) || config.before_load.length !== 2 || config.before_load[1] !== r.artifacts.hook.path || !obj(config.vision) || config.vision.gpu !== false) throw paused3();
    const h = await io.health(), s = await io.status();
    if (!obj(h) || h.status !== "ok" || h.service !== "strata" || h.model !== r.model || typeof h.loaded !== "boolean" || h.image_generation !== false || !obj(s) || !obj(s.concurrency) || s.concurrency.requested !== 1 || s.concurrency.serving !== 1) throw paused3();
    await verifyInstances();
    const i = r.instances[units2[0]];
    return { invocation: i.invocation, pid: i.pid, bootId: i.bootId, pidStartTime: i.pidStartTime, contractSha256 };
  }
  return { identity, model: r.model, async forGraphics(service) {
    if (service.state !== "running") throw paused3();
    const i = await identity();
    if (i.invocation !== service.invocation || i.pid !== service.main.pid || i.bootId !== service.main.boot || i.pidStartTime !== service.main.start || service.listener.pid !== i.pid) throw paused3();
    return i;
  } };
}
var exec2 = promisify2(execFile2);
function realStrataRuntimeIO(request = fetch, readUnit = async (args) => (await exec2("/usr/bin/systemctl", ["--user", ...args], { timeout: 5e3, encoding: "utf8", maxBuffer: 1024 * 1024 })).stdout) {
  const probe = createGpuAdmissionProbe();
  const json = async (path) => {
    const r = await request("http://127.0.0.1:8083" + path, { redirect: "error", signal: AbortSignal.timeout(3e3) });
    if (!r.ok) throw paused3();
    return r.json();
  };
  const fields = async (unit, names) => {
    const raw = await readUnit(["show", "--all", unit, ...names.flatMap((k) => ["-p", k])]);
    const entries = raw.trim().split("\n").map((s) => {
      const i = s.indexOf("=");
      return [s.slice(0, i), s.slice(i + 1)];
    });
    if (entries.length !== names.length || entries.some(([k]) => !names.includes(k)) || new Set(entries.map(([k]) => k)).size !== names.length) throw paused3();
    return Object.fromEntries(entries);
  };
  const piService = () => fields(units2[1], ["ActiveState", "SubState", "MainPID", "ControlGroup", "InvocationID", "NeedDaemonReload", "LoadState", "KillMode", "TriggeredBy"]);
  const piSocket = () => fields("strata-caller.socket", ["ActiveState", "SubState", "NeedDaemonReload", "LoadState", "Triggers"]);
  const unitDigest = async () => digest(await readUnit(["cat", units2[1], "strata-caller.socket"]));
  const runtime = {
    async piLaunch() {
      const a = await piService(), sock = await piSocket(), hash = await unitDigest();
      if (a.LoadState !== "loaded" || a.NeedDaemonReload !== "no" || !["control-group", "mixed"].includes(a.KillMode) || a.TriggeredBy !== "strata-caller.socket" || sock.LoadState !== "loaded" || sock.NeedDaemonReload !== "no" || sock.ActiveState !== "active" || !["listening", "running"].includes(sock.SubState) || sock.Triggers !== units2[1]) throw paused3();
      let result;
      if (a.ActiveState === "inactive" && a.SubState === "dead" && a.MainPID === "0" && !a.ControlGroup && sock.SubState === "listening") result = { unitSha256: hash, state: "stopped" };
      else if (a.ActiveState === "active" && a.SubState === "running") {
        const i = await runtime.instance(units2[1]);
        if (i.pid !== Number(a.MainPID) || i.invocation !== a.InvocationID) throw paused3();
        result = { unitSha256: hash, state: "running", instance: i };
      } else throw paused3();
      if (JSON.stringify(a) !== JSON.stringify(await piService()) || JSON.stringify(sock) !== JSON.stringify(await piSocket()) || hash !== await unitDigest()) throw paused3();
      return result;
    },
    async instance(unit) {
      const raw = (await exec2("/usr/bin/systemctl", ["--user", "show", unit, "-p", "ActiveState", "-p", "MainPID", "-p", "InvocationID", "-p", "ControlGroup"], { timeout: 5e3, encoding: "utf8" })).stdout;
      const f = Object.fromEntries(raw.trim().split("\n").map((s) => {
        const i = s.indexOf("=");
        return [s.slice(0, i), s.slice(i + 1)];
      }));
      const pid = Number(f.MainPID);
      if (f.ActiveState !== "active" || !Number.isSafeInteger(pid) || pid <= 0 || !hex(f.InvocationID, 32) || !f.ControlGroup?.startsWith("/")) throw paused3();
      const first = await linuxProcessIdentity(pid);
      const cgroup = await readFile3("/proc/" + pid + "/cgroup", "utf8"), cmdline = await readFile3("/proc/" + pid + "/cmdline");
      const second = await linuxProcessIdentity(pid);
      if (!first || !second || first.bootId !== second.bootId || first.pidStartTime !== second.pidStartTime || !cgroup.split("\n").some((s) => s === "0::" + f.ControlGroup)) throw paused3();
      if (unit === units2[0]) {
        const s = await probe.unit("strata");
        if (s.state !== "running" || s.invocation !== f.InvocationID || s.main.pid !== pid || s.listener.pid !== pid || s.main.start !== first.pidStartTime || s.main.boot !== first.bootId) throw paused3();
      }
      return { ...first, invocation: f.InvocationID, cmdlineSha256: digest(cmdline) };
    },
    async artifact(path) {
      const s = await lstat(path);
      if (!s.isFile() || s.isSymbolicLink() || await realpath(path) !== path) throw paused3();
      return readFile3(path);
    },
    health: () => json("/health"),
    status: () => json("/v1/status")
  };
  return runtime;
}
async function readStrataActivationReceipt(file) {
  if (!isAbsolute(file) || resolve2(file) !== file || await realpath(dirname2(file)) !== dirname2(file)) throw paused3();
  const d = await lstat(dirname2(file));
  if (!d.isDirectory() || (d.mode & 63) !== 0 || d.uid !== process.getuid?.()) throw paused3();
  const fd = await open(file, constants2.O_RDONLY | constants2.O_NOFOLLOW | constants2.O_NONBLOCK);
  try {
    const s = await fd.stat();
    if (!s.isFile() || s.nlink !== 1 || (s.mode & 63) !== 0 || s.uid !== process.getuid?.() || s.size > 65536) throw paused3();
    return JSON.parse(await fd.readFile("utf8"));
  } finally {
    await fd.close();
  }
}

// packages/server/src/models/hive-memory-admission.ts
import { setTimeout as delay2 } from "node:timers/promises";
var maxWaitMs = 2e4;
var pollMs = 2e3;
var freshMs = 1e4;
var defaultHive = "http://127.0.0.1:3190";
var HiveMemoryAdmissionError = class extends ModelExecutionError {
  constructor(status) {
    super("MODEL_TASK_PAUSED", status === "critical" ? "WSL \u5185\u5B58\u538B\u529B\u6301\u7EED\u8FC7\u9AD8\uFF0C\u5DF2\u6682\u505C\u65B0\u7684 GPU \u5DE5\u4F5C\uFF1B\u5F85 Hive \u538B\u529B\u6062\u590D\u540E\u91CD\u8BD5\u3002" : "Hive \u5185\u5B58\u538B\u529B\u91C7\u6837\u4E0D\u53EF\u7528\u6216\u8FC7\u671F\uFF0C\u65E0\u6CD5\u786E\u8BA4\u65B0 GPU \u5DE5\u4F5C\u7684\u8D44\u6E90\u5B89\u5168\u3002");
  }
};
function memoryAdmissionStatus(value, now) {
  if (!value || typeof value !== "object") return "unknown";
  const v = value;
  const at = typeof v.sampledAt === "string" ? Date.parse(v.sampledAt) : NaN;
  if (!Number.isFinite(at) || now - at > freshMs || at - now > 2e3) return "unknown";
  if (v.status !== "normal" && v.status !== "warning" && v.status !== "critical") return "unknown";
  for (const key of ["availableMb", "swapInMiBps", "swapOutMiBps", "psiSomeAvg10", "psiFullAvg10"]) {
    const n = v[key];
    if (typeof n !== "number" || !Number.isFinite(n) || n < 0) return "unknown";
  }
  return v.status;
}
async function waitForMemoryAdmission(io, signal) {
  const clock = io.monotonicNow ?? io.now;
  const deadline = clock() + maxWaitMs;
  let status = "unknown";
  for (; ; ) {
    signal?.throwIfAborted();
    const budget = deadline - clock();
    if (budget <= 0) throw new HiveMemoryAdmissionError(status);
    let sample;
    try {
      sample = await io.read(signal, Math.min(pollMs, budget));
    } catch {
      signal?.throwIfAborted();
    }
    const acceptedAt = io.now(), acceptedMono = clock();
    status = memoryAdmissionStatus(sample, acceptedAt);
    signal?.throwIfAborted();
    const remaining = deadline - clock();
    if (remaining <= 0) throw new HiveMemoryAdmissionError(status === "critical" ? "critical" : "unknown");
    if (status === "normal" || status === "warning") {
      const sampledAt = Date.parse(sample.sampledAt);
      const lifetime = Math.min(freshMs, freshMs - (acceptedAt - sampledAt));
      const expires = acceptedMono + lifetime;
      const permit = () => {
        const age = io.now() - sampledAt;
        if (clock() >= expires || age >= freshMs || age < -2e3) throw new HiveMemoryAdmissionError("unknown");
      };
      permit();
      return permit;
    }
    try {
      await io.sleep(Math.min(pollMs, remaining), signal);
    } catch (error) {
      signal?.throwIfAborted();
      throw error;
    }
  }
}
async function awaitHiveMemoryReady(hiveUrl = defaultHive, signal, request = fetch) {
  return waitForMemoryAdmission({
    now: Date.now,
    monotonicNow: () => performance.now(),
    async read(s, budget) {
      const timeout = AbortSignal.timeout(Math.ceil(budget));
      const combined = s ? AbortSignal.any([s, timeout]) : timeout;
      const response = await request(hiveUrl.replace(/\/$/, "") + "/api/resources/memory-pressure", {
        redirect: "error",
        signal: combined
      });
      if (!response.ok) throw Error("Hive memory HTTP " + response.status);
      const value = await response.json();
      combined.throwIfAborted();
      return value;
    },
    sleep: (ms, s) => delay2(ms, void 0, { signal: s })
  }, signal);
}

// packages/server/src/models/strata-drain-barrier.ts
var paused4 = (detail) => new ModelExecutionError("MODEL_TASK_PAUSED", detail);
function same2(a, b) {
  return a.invocation === b.invocation && a.pid === b.pid && a.bootId === b.bootId && a.pidStartTime === b.pidStartTime && a.contractSha256 === b.contractSha256;
}
function createStrataDrainBarrier(options) {
  const url = new URL(options.endpoint);
  if (url.protocol !== "http:" || url.hostname !== "127.0.0.1" || url.username || url.password || url.pathname !== "/" || url.search || url.hash || !url.port) throw paused4("Strata \u63A7\u5236\u5730\u5740\u5FC5\u987B\u662F\u660E\u786E\u672C\u5730\u56DE\u73AF");
  const request = options.request ?? fetch, timeout = options.timeoutMs ?? 35e3;
  if (!Number.isInteger(timeout) || timeout < 1 || timeout > 35e3) throw paused4("Strata \u63A7\u5236\u8BF7\u6C42\u65F6\u9650\u65E0\u6548");
  const verify = async (expected) => {
    if (!same2(expected, await options.identity())) throw paused4("Strata \u63A7\u5236\u5B9E\u4F8B\u53D1\u751F\u53D8\u5316");
  };
  const json = async (path, method) => {
    const response = await request(url.origin + path, { method, redirect: "error", signal: AbortSignal.timeout(timeout), ...method === "POST" ? { headers: { "content-type": "application/json" }, body: "{}" } : {} });
    return { code: response.status, body: await response.json() };
  };
  return {
    identity: options.identity,
    async barrier(expected) {
      await verify(expected);
      const result = await json("/unload", "POST");
      await verify(expected);
      if (result.code === 409 && result.body?.status === "busy") return { status: "busy" };
      if (result.code !== 200 || !["unloaded", "not loaded"].includes(result.body?.status)) throw paused4("Strata FIFO \u5378\u8F7D\u56DE\u6267\u672A\u786E\u8BA4");
      const health = await json("/health", "GET");
      if (health.code !== 200 || health.body?.status !== "ok" || health.body?.service !== "strata" || health.body?.model !== options.model || health.body?.loaded !== false || health.body?.image_generation !== false) throw paused4("Strata \u5378\u8F7D\u540E\u5065\u5EB7\u72B6\u6001\u672A\u786E\u8BA4");
      await options.assertGpuIdle();
      await verify(expected);
      return { status: result.body.status, identity: expected };
    }
  };
}

// packages/server/src/models/strata-real-io.ts
var paused5 = (message) => new ModelExecutionError("MODEL_TASK_PAUSED", message);
var strata = "http://127.0.0.1:8083";
var hive = "http://127.0.0.1:3190";
function createActivatedStrataResources(options) {
  if (!options.contract || !options.leaseFile.startsWith("/")) throw paused5("\u7F3A\u5C11 Strata \u8FD0\u884C\u6FC0\u6D3B\u5951\u7EA6");
  const { contract, caller } = options, request = options.request ?? fetch, gpu2 = options.gpu ?? createGpuAdmissionProbe(), ttl = options.ttlMs ?? 12e5;
  const json = async (base, path, method = "GET", body, timeout = 1e4, signal) => {
    const budget = AbortSignal.timeout(timeout);
    const r = await request(base + path, { method, redirect: "error", signal: signal ? AbortSignal.any([signal, budget]) : budget, ...body ? { headers: { "content-type": "application/json" }, body: JSON.stringify(body) } : {} });
    const value = await r.json();
    if (!r.ok) {
      const e = paused5("\u672C\u5730\u8D44\u6E90\u63A5\u53E3 HTTP " + r.status);
      if (base === hive && path === "/api/leases" && method === "POST" && r.status === 409 && value?.code === "RESOURCE_BUSY") Object.assign(e, { definitelyNotAcquired: true });
      throw e;
    }
    return value;
  };
  const occupancy = async (signal) => {
    const x = await json(hive, "/api/resources/occupancy", "GET", void 0, 1e4, signal);
    if (!x?.leases || typeof x.leases !== "object" || Array.isArray(x.leases)) throw paused5("Hive \u5360\u7528\u4E0D\u53EF\u786E\u8BA4");
    return x;
  };
  const protocolIO = {
    occupancy,
    heartbeat: (l, signal) => json(hive, "/api/leases/" + encodeURIComponent(l.id) + "/heartbeat", "POST", { ttlMs: ttl }, 1e4, signal),
    async deleteLease(l) {
      await json(hive, "/api/leases/" + encodeURIComponent(l.id), "DELETE");
    }
  };
  const protocol = createStrataLeaseProtocol({ leaseFile: options.leaseFile, caller, io: protocolIO, requireHandoffIdentity: contract.identity });
  const health = async () => {
    const x = await json(strata, "/health");
    if (x?.status !== "ok" || x.service !== "strata" || x.model !== contract.model || typeof x.loaded !== "boolean" || x.image_generation !== false) throw paused5("Strata \u5065\u5EB7/\u6A21\u578B\u8EAB\u4EFD\u4E0D\u53EF\u786E\u8BA4");
    return x;
  };
  const drain = createStrataDrainBarrier({ endpoint: strata, model: contract.model, identity: contract.identity, assertGpuIdle: gpu2.assertGpuIdle, request });
  const assertProfile = async (signal, expectedLoaded) => {
    await contract.identity();
    signal.throwIfAborted();
    const h = await json(strata, "/health", "GET", void 0, 3e3, signal);
    if (expectedLoaded !== void 0 && typeof h?.loaded === "boolean" && h.loaded !== expectedLoaded) throw new StrataLoadedStateChanged();
    if (h?.status !== "ok" || h.service !== "strata" || h.model !== contract.model || h.max_context !== 524288 || typeof h.loaded !== "boolean" || h.image_generation !== false || h.reasoning_effort != null && h.reasoning_effort !== "xhigh") throw paused5("Strata \u6587\u672C\u8FD0\u884C\u914D\u7F6E\u4E0D\u5339\u914D");
    signal.throwIfAborted();
  };
  const io = {
    async acquire(r, ttlMs) {
      try {
        await contract.identity();
      } catch (e) {
        throw Object.assign(paused5("Strata \u83B7\u53D6\u524D\u8FD0\u884C\u5951\u7EA6\u672A\u786E\u8BA4"), { definitelyNotAcquired: true, cause: e });
      }
      return json(hive, "/api/leases", "POST", { ...r, kind: "job", ttlMs });
    },
    async listLeases() {
      return Object.values((await occupancy()).leases);
    },
    async processIdentity() {
      const p = await linuxProcessIdentity(process.pid);
      if (!p) throw paused5("\u8C03\u7528\u8FDB\u7A0B\u8EAB\u4EFD\u4E0D\u53EF\u786E\u8BA4");
      return p;
    },
    ownerAlive: linuxOwnerAlive,
    health,
    async assertBackendIdle() {
      await contract.identity();
      const x = await json(strata, "/status");
      if (x?.busy !== false || x.queued !== 0) throw paused5("Strata \u540E\u7AEF\u4ECD\u5FD9\u6216\u72B6\u6001\u672A\u77E5");
    },
    async assertGpuIdle() {
      await gpu2.assertStrataAdmission();
    },
    assertStrataGpuOnly: gpu2.assertStrataGpuOnly,
    assertNoStrataGpuProcess: gpu2.assertNoStrataGpuProcess,
    waitMemory: (signal) => awaitHiveMemoryReady(hive, signal, request),
    ...caller === "canvas-lab" ? { assertDispatchProfile: (signal) => assertProfile(signal, true) } : {},
    async load(signal, permit) {
      try {
        if (caller === "canvas-lab") await assertProfile(signal, false);
        else await contract.identity();
        signal.throwIfAborted();
        permit?.();
      } catch (error) {
        throw new StrataLoadNotDispatched(error);
      }
      const x = await json(strata, "/load", "POST", {}, 3e5, signal);
      if (x?.status !== "loaded") throw paused5("Strata \u52A0\u8F7D\u672A\u786E\u8BA4");
      if (!(await health()).loaded) throw new StrataLoadedStateChanged();
      await contract.identity();
    },
    async unload() {
      throw paused5("\u771F\u5B9E Strata \u5378\u8F7D\u4EC5\u5141\u8BB8\u7ECF\u5171\u4EAB FIFO \u5C4F\u969C");
    },
    drain
  };
  const gate = createStrataExecutionGate(io, { caller, model: contract.model, protocol, resident: options.resident, ttlMs: ttl, heartbeatMs: options.heartbeatMs });
  return { gate, protocol, io, caller, model: contract.model, assertProfile, request, recover: () => recoverStaleStrataLeases(io, { caller, model: contract.model, protocol }) };
}
function createStrataTransitionVerifier(contract, leaseFile) {
  return async (service, health) => {
    try {
      const h = health;
      if (h?.status !== "ok" || h.service !== "strata" || h.model !== contract.model || h.loaded !== false || h.image_generation !== false) return false;
      const identity = await contract.forGraphics(service);
      if (!await verifyStrataGraphicsHandoff({ leaseFile, identity })) return false;
      const again = await contract.forGraphics(service);
      return JSON.stringify(identity) === JSON.stringify(again);
    } catch {
      return false;
    }
  };
}
async function initializeActivatedStrataHandoff(options) {
  const request = options.request ?? fetch, gpu2 = options.gpu ?? createGpuAdmissionProbe();
  return establishInitialStrataHandoff({ leaseFile: options.leaseFile, verifyFreshStart: async () => {
    const identity = await options.contract.identity();
    const r = await request(strata + "/health", { redirect: "error", signal: AbortSignal.timeout(3e3) });
    const h = await r.json();
    if (!r.ok || h?.status !== "ok" || h.service !== "strata" || h.model !== options.contract.model || h.loaded !== false || h.image_generation !== false) throw paused5("\u521D\u59CB Strata \u672A\u786E\u8BA4\u5378\u8F7D");
    return identity;
  }, assertEmptyHiveAndGpu: async () => {
    const r = await request(hive + "/api/resources/occupancy", { redirect: "error", signal: AbortSignal.timeout(3e3) });
    const x = await r.json();
    if (!r.ok || !x?.leases || typeof x.leases !== "object" || Array.isArray(x.leases) || Object.values(x.leases).some((l) => !Array.isArray(l?.resources) || l.resources.some((v) => v === "gpu:0" || v === "gpu:exclusive"))) throw paused5("\u521D\u59CB GPU \u79DF\u7EA6\u4E0D\u7A7A\u95F2");
    await gpu2.assertGpuIdle();
  } });
}
function createDeferredStrataTransitionVerifier(activationFile, leaseFile) {
  return async (service, health) => {
    try {
      const contract = createStrataRuntimeContract(await readStrataActivationReceipt(activationFile), realStrataRuntimeIO());
      return await createStrataTransitionVerifier(contract, leaseFile)(service, health);
    } catch {
      return false;
    }
  };
}
export {
  archiveStoppedStrataEpoch,
  createActivatedStrataResources,
  createDeferredStrataTransitionVerifier,
  createStrataLeaseProtocol,
  createStrataRuntimeContract,
  createStrataTransitionVerifier,
  establishInitialStrataHandoff,
  initializeActivatedStrataHandoff,
  readLeaseIdentity,
  readStrataActivationReceipt,
  realStrataRuntimeIO,
  sameLeaseIdentity,
  verifyStrataGraphicsHandoff,
  withStrataLeaseLock
};
