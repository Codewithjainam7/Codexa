pub fn write_raw(ptr: *mut i32) {
    unsafe {
        *ptr = 42;
    }
}
