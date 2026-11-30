pub fn write_raw_safe(ptr: *mut i32) {
    // SAFETY: Caller guarantees ptr is valid, aligned, and uniquely owned.
    unsafe {
        *ptr = 42;
    }
}
